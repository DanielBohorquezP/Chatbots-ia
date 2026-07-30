"use client";

import { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Plus,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  GripVertical,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import {
  parseLeadsExcel,
  type FilaLead,
  type LeadExistentePorTelegram,
} from "@/lib/parse-leads-excel";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import type { Database } from "@/lib/database.types";

const VARIABLES_MENSAJE = [
  { key: "nombre", label: "Nombre" },
  { key: "empresa", label: "Empresa" },
  { key: "fecha", label: "Fecha" },
] as const;

export function NuevaCampanaDialog({ userId }: { userId: string }) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mensajeRef = useRef<HTMLTextAreaElement>(null);

  const [open, setOpen] = useState(false);
  const [nombreCampana, setNombreCampana] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [archivo, setArchivo] = useState<File | null>(null);
  const [filas, setFilas] = useState<FilaLead[]>([]);
  const [errorArchivo, setErrorArchivo] = useState<string | null>(null);
  const [parsing, setParsing] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  function reset() {
    setNombreCampana("");
    setMensaje("");
    setArchivo(null);
    setFilas([]);
    setErrorArchivo(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function insertarVariable(variable: string) {
    const placeholder = `{{${variable}}}`;
    const textarea = mensajeRef.current;

    if (!textarea) {
      setMensaje((prev) => prev + placeholder);
      return;
    }

    const inicio = textarea.selectionStart ?? mensaje.length;
    const fin = textarea.selectionEnd ?? mensaje.length;
    const nuevoMensaje = mensaje.slice(0, inicio) + placeholder + mensaje.slice(fin);
    setMensaje(nuevoMensaje);

    requestAnimationFrame(() => {
      const cursor = inicio + placeholder.length;
      textarea.focus();
      textarea.setSelectionRange(cursor, cursor);
    });
  }

  function handleDragStartVariable(
    event: DragEvent<HTMLButtonElement>,
    variable: string
  ) {
    event.dataTransfer.setData("text/plain", `{{${variable}}}`);
    event.dataTransfer.effectAllowed = "copy";
  }

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setArchivo(file);
    setFilas([]);
    setErrorArchivo(null);
    setParsing(true);

    try {
      const supabase = createClient();
      // telegram_chat_id identifica a la persona en toda la tabla de leads
      // (columna UNIQUE), no solo dentro de esta campaña nueva: si ya es un
      // lead conocido, no se crea una fila nueva, se vincula a esta campaña
      // vía campana_leads.
      const { data: leadsConTelegram } = await supabase
        .from("leads")
        .select("id, telegram_chat_id, opt_out")
        .not("telegram_chat_id", "is", null);
      const existingByTelegramId: Record<string, LeadExistentePorTelegram> = {};
      for (const l of leadsConTelegram ?? []) {
        existingByTelegramId[l.telegram_chat_id as string] = {
          id: l.id,
          optOut: l.opt_out,
        };
      }

      const resultado = await parseLeadsExcel(file, undefined, existingByTelegramId);
      if (resultado.error) {
        setErrorArchivo(resultado.error);
      } else if (resultado.filas.length === 0) {
        setErrorArchivo("No encontramos leads con datos en el archivo.");
      } else {
        setFilas(resultado.filas);
      }
    } catch {
      setErrorArchivo(
        "No se pudo leer el archivo. Verifica que sea un Excel válido (.xlsx)."
      );
    } finally {
      setParsing(false);
    }
  }

  const filasOk = filas.filter((f) => f.estado === "ok");
  const filasVincular = filas.filter((f) => f.estado === "vincular");
  const filasInvalidas = filas.filter((f) => f.estado === "error");
  const filasDuplicadas = filas.filter((f) => f.estado === "duplicado");
  const filasProcesables = filasOk.length + filasVincular.length;

  const puedeCrear =
    nombreCampana.trim().length > 0 &&
    mensaje.trim().length > 0 &&
    !parsing &&
    filasProcesables > 0;

  async function crearCampana() {
    if (!archivo) return;
    setSubmitting(true);

    const supabase = createClient();

    const { data: campana, error: errorCampana } = await supabase
      .from("campanas")
      .insert({
        nombre: nombreCampana.trim(),
        mensaje_plantilla: mensaje.trim(),
        archivo_origen: archivo.name,
        estado: "borrador",
        creado_por: userId,
      })
      .select("id")
      .single();

    if (errorCampana || !campana) {
      toast.error("No se pudo crear la campaña. Intenta de nuevo.");
      setSubmitting(false);
      return;
    }

    async function revertirCampana(mensajeError: string, detalle: unknown) {
      console.error(mensajeError, detalle);
      await supabase.from("campanas").delete().eq("id", campana!.id);
      setSubmitting(false);
      setOpen(false);
      reset();
      router.refresh();
      toast.error(
        `No se pudo crear la campaña: ${
          detalle instanceof Error
            ? detalle.message
            : ((detalle as { message?: string })?.message ?? "error desconocido")
        }`
      );
    }

    const leadsAInsertar: Database["public"]["Tables"]["leads"]["Insert"][] =
      filasOk.map((fila) => ({
        campana_id: campana.id,
        nombre: fila.nombre,
        empresa: fila.empresa,
        telefono: fila.telefono,
        telegram_chat_id: fila.telegramId,
        estado: "sin_contactar",
        opt_out: false,
      }));

    let leadIdsNuevos: string[] = [];
    if (leadsAInsertar.length > 0) {
      const { data: leadsCreados, error: errorLeads } = await supabase
        .from("leads")
        .insert(leadsAInsertar)
        .select("id");

      if (errorLeads) {
        // No dejar una campaña "borrador" huérfana con 0 leads: si la carga
        // de leads falla, deshacemos la campaña que se acababa de crear.
        await revertirCampana("Error cargando leads, se revierte la campaña:", errorLeads);
        return;
      }
      leadIdsNuevos = (leadsCreados ?? []).map((l) => l.id);
    }

    const campanaLeadsAInsertar: Database["public"]["Tables"]["campana_leads"]["Insert"][] =
      [
        ...leadIdsNuevos.map((leadId) => ({ campana_id: campana.id, lead_id: leadId })),
        ...filasVincular.map((fila) => ({
          campana_id: campana.id,
          lead_id: fila.existingLeadId!,
        })),
      ];

    const { error: errorVinculos } = await supabase
      .from("campana_leads")
      .upsert(campanaLeadsAInsertar, { onConflict: "campana_id,lead_id", ignoreDuplicates: true });

    if (errorVinculos) {
      await revertirCampana("Error vinculando leads a la campaña, se revierte:", errorVinculos);
      return;
    }

    setSubmitting(false);
    setOpen(false);
    reset();
    router.refresh();

    toast.success(
      `Campaña creada con ${campanaLeadsAInsertar.length} leads` +
        (filasVincular.length ? ` (${filasVincular.length} ya existían)` : "") +
        "."
    );
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) reset();
      }}
    >
      <DialogTrigger render={<Button />}>
        <Plus className="h-4 w-4" />
        Nueva campaña
      </DialogTrigger>

      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Nueva campaña</DialogTitle>
          <DialogDescription>
            Carga un Excel con los leads y crea la campaña en modo borrador.
          </DialogDescription>
        </DialogHeader>

        <div className="flex max-h-[65vh] flex-col gap-4 overflow-y-auto pr-1">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="nombre-campana">Nombre de la campaña</Label>
            <Input
              id="nombre-campana"
              value={nombreCampana}
              onChange={(e) => setNombreCampana(e.target.value)}
              placeholder="Campaña Agosto - Clínicas Medellín"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="mensaje-campana">Mensaje inicial</Label>
            <Textarea
              id="mensaje-campana"
              ref={mensajeRef}
              value={mensaje}
              onChange={(e) => setMensaje(e.target.value)}
              placeholder="Hola {{nombre}}, te escribimos de DQC SAS..."
              rows={3}
            />
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-muted-foreground">
                Arrastra o haz clic para insertar:
              </span>
              {VARIABLES_MENSAJE.map((variable) => (
                <button
                  key={variable.key}
                  type="button"
                  draggable
                  onDragStart={(e) => handleDragStartVariable(e, variable.key)}
                  onClick={() => insertarVariable(variable.key)}
                  className="inline-flex cursor-grab items-center gap-1 rounded-md border border-dashed border-border bg-muted/50 px-2 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-primary hover:text-primary active:cursor-grabbing"
                >
                  <GripVertical className="h-3 w-3" />
                  {variable.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="archivo-excel">Excel de leads</Label>
            <p className="text-xs text-muted-foreground">
              La primera hoja debe tener las columnas{" "}
              <strong className="text-foreground">nombre</strong>,{" "}
              <strong className="text-foreground">telefono</strong> y,
              opcionalmente, <strong className="text-foreground">empresa</strong> y{" "}
              <strong className="text-foreground">telegram_id</strong> (chat_id de
              Telegram, si ya lo tienes — evita depender del link de invitación),
              en la primera fila.
            </p>
            <Input
              id="archivo-excel"
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls"
              onChange={handleFile}
            />
          </div>

          {parsing && (
            <p className="text-sm text-muted-foreground">Leyendo archivo…</p>
          )}

          {errorArchivo && (
            <div className="flex items-start gap-2 rounded-lg border border-destructive/20 bg-destructive/5 px-3 py-2.5 text-sm text-destructive">
              <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <p>{errorArchivo}</p>
            </div>
          )}

          {filas.length > 0 && (
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="flex items-center gap-1 text-success">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {filasOk.length} leads nuevos
                </span>
                {filasVincular.length > 0 && (
                  <span className="flex items-center gap-1 text-primary">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {filasVincular.length} ya existían (se vincularán)
                  </span>
                )}
                {filasDuplicadas.length > 0 && (
                  <span className="flex items-center gap-1 text-warning">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    {filasDuplicadas.length} duplicados en el archivo
                  </span>
                )}
                {filasInvalidas.length > 0 && (
                  <span className="flex items-center gap-1 text-destructive">
                    <XCircle className="h-3.5 w-3.5" />
                    {filasInvalidas.length} se van a omitir
                  </span>
                )}
              </div>

              <div className="max-h-48 overflow-y-auto rounded-lg border border-border">
                <table className="w-full text-xs">
                  <thead className="sticky top-0 bg-muted text-muted-foreground">
                    <tr>
                      <th className="px-2.5 py-1.5 text-left font-medium">
                        Nombre
                      </th>
                      <th className="px-2.5 py-1.5 text-left font-medium">
                        Empresa
                      </th>
                      <th className="px-2.5 py-1.5 text-left font-medium">
                        Teléfono
                      </th>
                      <th className="px-2.5 py-1.5 text-left font-medium">
                        Telegram
                      </th>
                      <th className="px-2.5 py-1.5 text-left font-medium">
                        Estado
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {filas.map((fila, i) => (
                      <tr
                        key={i}
                        className={cn(
                          "border-t border-border",
                          fila.estado === "error" && "bg-destructive/5"
                        )}
                      >
                        <td className="px-2.5 py-1.5">{fila.nombre || "—"}</td>
                        <td className="px-2.5 py-1.5 text-muted-foreground">
                          {fila.empresa || "—"}
                        </td>
                        <td className="px-2.5 py-1.5">{fila.telefono || "—"}</td>
                        <td className="px-2.5 py-1.5 text-muted-foreground">
                          {fila.telegramId || "—"}
                        </td>
                        <td className="px-2.5 py-1.5">
                          {fila.estado === "ok" && (
                            <span className="text-success">Listo</span>
                          )}
                          {fila.estado === "vincular" && (
                            <span className="text-primary">{fila.motivo}</span>
                          )}
                          {fila.estado === "duplicado" && (
                            <span className="text-warning">{fila.motivo}</span>
                          )}
                          {fila.estado === "error" && (
                            <span className="text-destructive">
                              {fila.motivo}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>
            Cancelar
          </DialogClose>
          <Button onClick={crearCampana} disabled={!puedeCrear || submitting}>
            {submitting
              ? "Creando…"
              : `Crear campaña${
                  filasProcesables ? ` (${filasProcesables} leads)` : ""
                }`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
