"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Upload, CheckCircle2, AlertTriangle, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import type { Database, EstadoCampana } from "@/lib/database.types";

type CampanaOpcion = { id: string; nombre: string; creado_en: string; estado: EstadoCampana };

export function CargarLeadsDialog({ campanas }: { campanas: CampanaOpcion[] }) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [open, setOpen] = useState(false);
  const [campanaId, setCampanaId] = useState("");
  const [existingPhones, setExistingPhones] = useState<string[]>([]);
  const [existingByTelegramId, setExistingByTelegramId] = useState<
    Record<string, LeadExistentePorTelegram>
  >({});
  const [loadingPhones, setLoadingPhones] = useState(false);
  const [filas, setFilas] = useState<FilaLead[]>([]);
  const [errorArchivo, setErrorArchivo] = useState<string | null>(null);
  const [parsing, setParsing] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const campanasDisponibles = campanas.filter((c) => c.estado !== "finalizada");

  const campanaSelectItems = campanasDisponibles.reduce<Record<string, string>>(
    (items, c) => {
      items[c.id] = c.nombre;
      return items;
    },
    {}
  );

  function reset() {
    setCampanaId("");
    setExistingPhones([]);
    setExistingByTelegramId({});
    setFilas([]);
    setErrorArchivo(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function handleCampanaChange(id: string | null) {
    setCampanaId(id ?? "");
    setFilas([]);
    setErrorArchivo(null);
    if (fileInputRef.current) fileInputRef.current.value = "";

    if (!id) {
      setExistingPhones([]);
      setExistingByTelegramId({});
      return;
    }

    setLoadingPhones(true);
    const supabase = createClient();
    const [{ data: leadsCampana }, { data: leadsConTelegram }] = await Promise.all([
      // El teléfono solo se compara dentro de esta campaña (para no re-agregar
      // dos veces al mismo número aquí); telegram_chat_id en cambio identifica
      // a la persona en toda la tabla, así que se revisa contra todos los leads.
      supabase.from("leads").select("telefono").eq("campana_id", id),
      supabase.from("leads").select("id, telegram_chat_id, opt_out").not("telegram_chat_id", "is", null),
    ]);
    setExistingPhones((leadsCampana ?? []).map((l) => l.telefono));
    const porTelegram: Record<string, LeadExistentePorTelegram> = {};
    for (const l of leadsConTelegram ?? []) {
      porTelegram[l.telegram_chat_id as string] = { id: l.id, optOut: l.opt_out };
    }
    setExistingByTelegramId(porTelegram);
    setLoadingPhones(false);
  }

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setFilas([]);
    setErrorArchivo(null);
    setParsing(true);

    try {
      const resultado = await parseLeadsExcel(file, existingPhones, existingByTelegramId);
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

  const filasAInsertar = filas.filter((f) => f.estado === "ok");
  const filasAVincular = filas.filter((f) => f.estado === "vincular");
  const filasProcesables = filasAInsertar.length + filasAVincular.length;
  const filasOmitidas = filas.filter(
    (f) => f.estado !== "ok" && f.estado !== "vincular"
  );

  const puedeCargar =
    campanaId.length > 0 &&
    !parsing &&
    !loadingPhones &&
    filasProcesables > 0;

  async function cargarLeads() {
    if (!campanaId) return;
    setSubmitting(true);

    const supabase = createClient();

    const leadsAInsertar: Database["public"]["Tables"]["leads"]["Insert"][] =
      filasAInsertar.map((fila) => ({
        campana_id: campanaId,
        nombre: fila.nombre,
        empresa: fila.empresa,
        telefono: fila.telefono,
        telegram_chat_id: fila.telegramId,
        estado: "sin_contactar",
        opt_out: false,
      }));

    let leadIdsNuevos: string[] = [];
    if (leadsAInsertar.length > 0) {
      const { data: leadsCreados, error } = await supabase
        .from("leads")
        .insert(leadsAInsertar)
        .select("id");

      if (error) {
        console.error("Error cargando leads:", error);
        setSubmitting(false);
        toast.error(`No se pudieron cargar los leads: ${error.message}`);
        return;
      }
      leadIdsNuevos = (leadsCreados ?? []).map((l) => l.id);
    }

    const campanaLeadsAInsertar: Database["public"]["Tables"]["campana_leads"]["Insert"][] =
      [
        ...leadIdsNuevos.map((leadId) => ({ campana_id: campanaId, lead_id: leadId })),
        ...filasAVincular.map((fila) => ({
          campana_id: campanaId,
          lead_id: fila.existingLeadId!,
        })),
      ];

    const { error: errorVinculos } = await supabase
      .from("campana_leads")
      .upsert(campanaLeadsAInsertar, { onConflict: "campana_id,lead_id", ignoreDuplicates: true });

    setSubmitting(false);

    if (errorVinculos) {
      console.error("Error vinculando leads a la campaña:", errorVinculos);
      toast.error(`Los leads nuevos se cargaron, pero fallaron los vínculos: ${errorVinculos.message}`);
      return;
    }

    setOpen(false);
    reset();
    router.refresh();
    toast.success(
      `${campanaLeadsAInsertar.length} leads cargados` +
        (filasAVincular.length ? ` (${filasAVincular.length} ya existían)` : "") +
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
      <DialogTrigger render={<Button variant="outline" />}>
        <Upload className="h-4 w-4" />
        Cargar leads
      </DialogTrigger>

      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Cargar leads</DialogTitle>
          <DialogDescription>
            Sube un Excel con leads y agrégalos a una campaña existente.
          </DialogDescription>
        </DialogHeader>

        <div className="flex max-h-[65vh] flex-col gap-4 overflow-y-auto pr-1">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="campana-destino">Campaña destino</Label>
            {campanasDisponibles.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No hay campañas disponibles para cargar leads. Crea o reactiva una
                campaña primero.
              </p>
            ) : (
              <Select
                items={campanaSelectItems}
                value={campanaId}
                onValueChange={(v) => handleCampanaChange(v)}
              >
                <SelectTrigger id="campana-destino" className="w-full">
                  <SelectValue placeholder="Elige una campaña" />
                </SelectTrigger>
                <SelectContent>
                  {campanasDisponibles.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.nombre}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="archivo-excel-leads">Excel de leads</Label>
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
              id="archivo-excel-leads"
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls"
              onChange={handleFile}
              disabled={!campanaId || loadingPhones}
            />
          </div>

          {loadingPhones && (
            <p className="text-sm text-muted-foreground">
              Verificando leads existentes…
            </p>
          )}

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
                  {filasAInsertar.length} leads nuevos
                </span>
                {filasAVincular.length > 0 && (
                  <span className="flex items-center gap-1 text-primary">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {filasAVincular.length} ya existían (se vincularán)
                  </span>
                )}
                {filasOmitidas.length > 0 && (
                  <span className="flex items-center gap-1 text-warning">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    {filasOmitidas.length} se van a omitir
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
                          fila.estado !== "ok" && fila.estado !== "vincular" && "bg-warning/5"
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
          <Button onClick={cargarLeads} disabled={!puedeCargar || submitting}>
            {submitting
              ? "Cargando…"
              : `Cargar leads${filasProcesables ? ` (${filasProcesables})` : ""}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
