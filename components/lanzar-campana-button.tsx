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

    const { error: errorLeads } = await supabase
      .from("leads")
      .update({ estado: "contactado" })
      .eq("campana_id", campanaId)
      .eq("estado", "sin_contactar");

    setSubmitting(false);
    setOpen(false);
    router.refresh();

    if (errorLeads) {
      toast.error(
        "La campaña quedó activa, pero hubo un problema actualizando los leads."
      );
      return;
    }

    toast.success(`"${campanaNombre}" está activa.`);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="sm" variant="outline" />}>
        <Rocket className="h-3.5 w-3.5" />
        Lanzar
      </DialogTrigger>

      <DialogContent>
        <DialogHeader>
          <DialogTitle>¿Lanzar &quot;{campanaNombre}&quot;?</DialogTitle>
          <DialogDescription>
            {leadsPendientes > 0
              ? `Se marcarán ${leadsPendientes} ${leadsPendientes === 1 ? "lead" : "leads"} como contactados. Esto es una simulación: el envío real lo hace el chatbot cuando esté integrado.`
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
      </DialogContent>
    </Dialog>
  );
}
