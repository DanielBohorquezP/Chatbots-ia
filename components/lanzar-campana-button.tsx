"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Rocket } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { createClient } from "@/lib/supabase/client";
import { buildTelegramDeepLink } from "@/lib/telegram";
import { CopiarLinkButton } from "@/components/copiar-link-button";

type LeadContactado = { id: string; nombre: string; telefono: string };

export function LanzarCampanaButton({
  campanaId,
  campanaNombre,
  leadsPendientes,
}: {
  campanaId: string;
  campanaNombre: string;
  leadsPendientes: number;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [leadsContactados, setLeadsContactados] = useState<
    LeadContactado[] | null
  >(null);

  async function lanzarCampana() {
    setSubmitting(true);
    const supabase = createClient();

    const { error: errorCampana } = await supabase
      .from("campanas")
      .update({ estado: "activa" })
      .eq("id", campanaId);

    if (errorCampana) {
      toast.error("No se pudo lanzar la campaña. Intenta de nuevo.");
      setSubmitting(false);
      return;
    }

    // Un lead puede estar en varias campañas, así que "pendiente" vive en
    // campana_leads (por campaña), no en leads.estado (que es el estado
    // global de la conversación de esa persona con el bot).
    const { data: pendientes, error: errorPendientes } = await supabase
      .from("campana_leads")
      .select("lead_id")
      .eq("campana_id", campanaId)
      .eq("enviado", false);

    if (errorPendientes) {
      setSubmitting(false);
      setOpen(false);
      router.refresh();
      toast.error(
        "La campaña quedó activa, pero hubo un problema actualizando los leads."
      );
      return;
    }

    const leadIds = (pendientes ?? []).map((p) => p.lead_id);
    let leadsActualizados: LeadContactado[] | null = null;
    let enviadosAuto = 0;

    if (leadIds.length > 0) {
      // Leads que ya iniciaron conversación antes (tienen telegram_chat_id):
      // el bot les manda la plantilla real directo, sin deep link. Esta
      // llamada puede fallar (bot apagado, túnel caído) sin frenar el resto
      // del flujo — esos leads simplemente caen al camino del link manual.
      let enviadosLeadIds: string[] = [];
      try {
        const res = await fetch("/api/lanzar-campana", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ campanaId }),
        });
        const data = await res.json();
        enviadosLeadIds = data?.enviadosLeadIds ?? [];
        enviadosAuto = enviadosLeadIds.length;
      } catch (err) {
        console.error("Error llamando a /api/lanzar-campana:", err);
      }

      const leadIdsRestantes = leadIds.filter((id) => !enviadosLeadIds.includes(id));

      if (leadIdsRestantes.length > 0) {
        const [{ error: errorCampanaLeads }, { error: errorLeads }, { data: leadsData, error: errorSelect }] =
          await Promise.all([
            supabase
              .from("campana_leads")
              .update({ enviado: true, enviado_en: new Date().toISOString() })
              .eq("campana_id", campanaId)
              .eq("enviado", false),
            // Solo sube de "sin_contactar" a "contactado" el estado global del
            // lead; si ya venía más avanzado por otra campaña/conversación, no
            // se toca.
            supabase
              .from("leads")
              .update({ estado: "contactado" })
              .in("id", leadIdsRestantes)
              .eq("estado", "sin_contactar"),
            // Se trae aparte (no del update de arriba) porque ese update solo
            // afecta a los leads que seguían en "sin_contactar": un lead ya
            // contactado por otra campaña también necesita su link acá.
            supabase.from("leads").select("id, nombre, telefono").in("id", leadIdsRestantes),
          ]);

        setSubmitting(false);
        router.refresh();

        if (errorCampanaLeads || errorLeads || errorSelect) {
          toast.error(
            "La campaña quedó activa, pero hubo un problema actualizando los leads."
          );
          setOpen(false);
          return;
        }

        leadsActualizados = leadsData;
      } else {
        setSubmitting(false);
        router.refresh();
      }
    } else {
      setSubmitting(false);
      router.refresh();
    }

    toast.success(
      `"${campanaNombre}" está activa.` +
        (enviadosAuto > 0 ? ` ${enviadosAuto} mensajes enviados automáticamente.` : "")
    );

    if (leadsActualizados && leadsActualizados.length > 0) {
      setLeadsContactados(leadsActualizados);
    } else {
      setOpen(false);
    }
  }

  function cerrar() {
    setOpen(false);
    setLeadsContactados(null);
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? setOpen(true) : cerrar())}>
      <DialogTrigger render={<Button size="sm" variant="outline" />}>
        <Rocket className="h-3.5 w-3.5" />
        Lanzar
      </DialogTrigger>

      <DialogContent>
        {leadsContactados ? (
          <>
            <DialogHeader>
              <DialogTitle>Enviar por Telegram</DialogTitle>
              <DialogDescription>
                El chatbot no puede escribirle primero a un lead — Telegram
                exige que la persona abra este link y presione &quot;Iniciar&quot;.
                Comparte cada link (WhatsApp, SMS, en persona) para que el bot
                arranque la conversación con el mensaje de la campaña.
              </DialogDescription>
            </DialogHeader>

            <div className="flex max-h-72 flex-col gap-2 overflow-y-auto">
              {leadsContactados.map((lead) => {
                const link = buildTelegramDeepLink(lead.id);
                return (
                  <div
                    key={lead.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-border p-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">
                        {lead.nombre}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {lead.telefono}
                      </p>
                    </div>
                    {link ? (
                      <CopiarLinkButton link={link} />
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        Configura NEXT_PUBLIC_TELEGRAM_BOT_USERNAME
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            <DialogFooter>
              <Button onClick={cerrar}>Listo</Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>¿Lanzar &quot;{campanaNombre}&quot;?</DialogTitle>
              <DialogDescription>
                {leadsPendientes > 0
                  ? `Se marcarán ${leadsPendientes} ${leadsPendientes === 1 ? "lead" : "leads"} como contactados y te daré el link de Telegram de cada uno para que el bot arranque la conversación.`
                  : "Esta campaña no tiene leads sin contactar, pero de todas formas quedará activa."}
              </DialogDescription>
            </DialogHeader>

            <DialogFooter>
              <DialogClose render={<Button variant="outline" />}>
                Cancelar
              </DialogClose>
              <Button onClick={lanzarCampana} disabled={submitting}>
                {submitting ? "Lanzando…" : "Lanzar campaña"}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
