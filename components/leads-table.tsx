"use client";

import { useMemo, useState } from "react";
import * as XLSX from "xlsx";
import { Search, Download, BadgeCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EstadoBadge } from "@/components/estado-badge";
import { EmptyState } from "@/components/empty-state";
import { CopiarLinkButton } from "@/components/copiar-link-button";
import { ESTADO_CONFIG, ESTADO_ORDER } from "@/lib/estado-config";
import { buildTelegramDeepLink } from "@/lib/telegram";
import type { Database, EstadoCampana } from "@/lib/database.types";

type LeadRow = Pick<
  Database["public"]["Tables"]["leads"]["Row"],
  | "id"
  | "nombre"
  | "empresa"
  | "telefono"
  | "estado"
  | "campana_id"
  | "telegram_chat_id"
  | "creado_en"
  | "actualizado_en"
> & { cita_fecha_hora: string | null };

type CampanaRow = { id: string; nombre: string; creado_en: string; estado: EstadoCampana };

type CampanaLeadRow = Pick<
  Database["public"]["Tables"]["campana_leads"]["Row"],
  "campana_id" | "lead_id"
>;

type CampoFecha = "creado_lead" | "campana_creada" | "cita";

const CAMPO_FECHA_LABELS: Record<CampoFecha, string> = {
  creado_lead: "Fecha de creación del lead",
  campana_creada: "Fecha de subida de la campaña",
  cita: "Fecha de la cita",
};

function formatFecha(fecha: string | null) {
  if (!fecha) return "—";
  return new Intl.DateTimeFormat("es-CO", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(fecha));
}

function formatFechaCorta(fecha: string) {
  return new Intl.DateTimeFormat("es-CO", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(fecha));
}

function inicioDelDia(fecha: string) {
  const d = new Date(fecha + "T00:00:00");
  return d.getTime();
}

function finDelDia(fecha: string) {
  const d = new Date(fecha + "T23:59:59.999");
  return d.getTime();
}

export function LeadsTable({
  leads,
  campanas,
  campanaLeads,
}: {
  leads: LeadRow[];
  campanas: CampanaRow[];
  campanaLeads: CampanaLeadRow[];
}) {
  const [busqueda, setBusqueda] = useState("");
  const [estadoFiltro, setEstadoFiltro] = useState<string>("todos");
  const [campanaFiltro, setCampanaFiltro] = useState<string>("todas");
  const [campoFecha, setCampoFecha] = useState<CampoFecha>("creado_lead");
  const [fechaDesde, setFechaDesde] = useState("");
  const [fechaHasta, setFechaHasta] = useState("");

  const campanaPorId = useMemo(
    () =>
      new Map(
        campanas.map((c) => [c.id, { nombre: c.nombre, creado_en: c.creado_en }])
      ),
    [campanas]
  );

  // Un lead puede estar vinculado a varias campañas (campana_leads); si por
  // alguna razón no tiene ningún vínculo todavía, mostramos su campaña de
  // origen (leads.campana_id) como fallback.
  const campanaIdsPorLead = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const vinculo of campanaLeads) {
      const actuales = map.get(vinculo.lead_id) ?? [];
      actuales.push(vinculo.campana_id);
      map.set(vinculo.lead_id, actuales);
    }
    return map;
  }, [campanaLeads]);

  function campanasDeLead(lead: LeadRow): string[] {
    return campanaIdsPorLead.get(lead.id) ?? [lead.campana_id];
  }

  const campoFechaSelectItems = useMemo<Record<string, string>>(
    () => CAMPO_FECHA_LABELS,
    []
  );

  const estadoSelectItems = useMemo(() => {
    const items: Record<string, string> = { todos: "Todos los estados" };
    for (const estado of ESTADO_ORDER) {
      items[estado] = ESTADO_CONFIG[estado].label;
    }
    return items;
  }, []);

  const campanaSelectItems = useMemo(() => {
    const items: Record<string, string> = { todas: "Todas las campañas" };
    for (const campana of campanas) {
      items[campana.id] = campana.nombre;
    }
    return items;
  }, [campanas]);

  const leadsFiltrados = useMemo(() => {
    const query = busqueda.trim().toLowerCase();
    const desdeMs = fechaDesde ? inicioDelDia(fechaDesde) : null;
    const hastaMs = fechaHasta ? finDelDia(fechaHasta) : null;

    return leads.filter((lead) => {
      if (estadoFiltro !== "todos" && lead.estado !== estadoFiltro) {
        return false;
      }
      if (campanaFiltro !== "todas") {
        const campanasLead = campanaIdsPorLead.get(lead.id) ?? [lead.campana_id];
        if (!campanasLead.includes(campanaFiltro)) return false;
      }

      if (desdeMs !== null || hastaMs !== null) {
        const valor =
          campoFecha === "creado_lead"
            ? lead.creado_en
            : campoFecha === "campana_creada"
              ? (campanaPorId.get(lead.campana_id)?.creado_en ?? null)
              : lead.cita_fecha_hora;

        if (!valor) return false;
        const valorMs = new Date(valor).getTime();
        if (desdeMs !== null && valorMs < desdeMs) return false;
        if (hastaMs !== null && valorMs > hastaMs) return false;
      }

      if (!query) return true;

      return (
        lead.nombre.toLowerCase().includes(query) ||
        (lead.empresa?.toLowerCase().includes(query) ?? false) ||
        lead.telefono.toLowerCase().includes(query)
      );
    });
  }, [
    leads,
    busqueda,
    estadoFiltro,
    campanaFiltro,
    campoFecha,
    fechaDesde,
    fechaHasta,
    campanaPorId,
    campanaIdsPorLead,
  ]);

  function nombresCampanas(lead: LeadRow) {
    return campanasDeLead(lead)
      .map((id) => campanaPorId.get(id)?.nombre)
      .filter((nombre): nombre is string => Boolean(nombre));
  }

  function exportarExcel() {
    const filas = leadsFiltrados.map((lead) => ({
      Nombre: lead.nombre,
      Empresa: lead.empresa ?? "",
      Teléfono: lead.telefono,
      Estado: ESTADO_CONFIG[lead.estado].label,
      Campaña: nombresCampanas(lead).join(", "),
      "Fecha de creación del lead": formatFecha(lead.creado_en),
      "Fecha de la cita": formatFecha(lead.cita_fecha_hora),
      Actualizado: formatFecha(lead.actualizado_en),
    }));

    const hoja = XLSX.utils.json_to_sheet(filas);
    const libro = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(libro, hoja, "Leads");

    const fecha = new Intl.DateTimeFormat("en-CA").format(new Date());
    XLSX.writeFile(libro, `leads-dqc-${fecha}.xlsx`);
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por nombre, empresa o teléfono…"
            className="pl-9"
          />
        </div>

        <Select
          items={estadoSelectItems}
          value={estadoFiltro}
          onValueChange={(v) => setEstadoFiltro(v ?? "todos")}
        >
          <SelectTrigger className="w-full sm:w-52">
            <SelectValue placeholder="Todos los estados" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos los estados</SelectItem>
            {ESTADO_ORDER.map((estado) => (
              <SelectItem key={estado} value={estado}>
                {ESTADO_CONFIG[estado].label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          items={campanaSelectItems}
          value={campanaFiltro}
          onValueChange={(v) => setCampanaFiltro(v ?? "todas")}
        >
          <SelectTrigger className="w-full sm:w-52">
            <SelectValue placeholder="Todas las campañas" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todas">Todas las campañas</SelectItem>
            {campanas.map((campana) => (
              <SelectItem key={campana.id} value={campana.id}>
                {campana.nombre}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Select
          items={campoFechaSelectItems}
          value={campoFecha}
          onValueChange={(v) => setCampoFecha((v as CampoFecha) ?? "creado_lead")}
        >
          <SelectTrigger className="w-full sm:w-64">
            <SelectValue placeholder="Fecha de creación del lead" />
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(CAMPO_FECHA_LABELS) as CampoFecha[]).map((campo) => (
              <SelectItem key={campo} value={campo}>
                {CAMPO_FECHA_LABELS[campo]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="flex items-center gap-2">
          <Input
            type="date"
            value={fechaDesde}
            onChange={(e) => setFechaDesde(e.target.value)}
            className="w-full sm:w-40"
            aria-label="Desde"
          />
          <span className="text-sm text-muted-foreground">–</span>
          <Input
            type="date"
            value={fechaHasta}
            onChange={(e) => setFechaHasta(e.target.value)}
            className="w-full sm:w-40"
            aria-label="Hasta"
          />
        </div>

        {(fechaDesde || fechaHasta) && (
          <button
            type="button"
            onClick={() => {
              setFechaDesde("");
              setFechaHasta("");
            }}
            className="text-left text-sm text-muted-foreground underline-offset-2 hover:text-foreground hover:underline sm:text-center"
          >
            Limpiar fechas
          </button>
        )}
      </div>

      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {leadsFiltrados.length} de {leads.length}{" "}
          {leads.length === 1 ? "lead" : "leads"}
        </p>
        <Button
          variant="outline"
          size="sm"
          onClick={exportarExcel}
          disabled={leadsFiltrados.length === 0}
        >
          <Download className="h-4 w-4" />
          Exportar a Excel
        </Button>
      </div>

      {leadsFiltrados.length === 0 ? (
        <EmptyState
          icon={Search}
          title="Sin resultados"
          description="No hay leads que coincidan con la búsqueda o los filtros aplicados."
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Lead</TableHead>
                <TableHead>Teléfono</TableHead>
                <TableHead>Campaña</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Cita</TableHead>
                <TableHead>Telegram</TableHead>
                <TableHead>Actualizado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {leadsFiltrados.map((lead) => {
                const estadoInfo = ESTADO_CONFIG[lead.estado];
                return (
                  <TableRow key={lead.id}>
                    <TableCell>
                      <p className="font-medium text-foreground">
                        {lead.nombre}
                      </p>
                      {lead.empresa && (
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {lead.empresa}
                        </p>
                      )}
                    </TableCell>
                    <TableCell className="font-mono text-sm tabular-nums text-foreground">
                      {lead.telefono}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {nombresCampanas(lead).length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {nombresCampanas(lead).map((nombre) => (
                            <span
                              key={nombre}
                              className="rounded-full bg-muted px-2 py-0.5 text-xs"
                            >
                              {nombre}
                            </span>
                          ))}
                        </div>
                      ) : (
                        "—"
                      )}
                      {campanaPorId.get(lead.campana_id) && (
                        <p className="mt-0.5 text-xs tabular-nums text-muted-foreground/70">
                          Origen: {formatFechaCorta(
                            campanaPorId.get(lead.campana_id)!.creado_en
                          )}
                        </p>
                      )}
                    </TableCell>
                    <TableCell>
                      <EstadoBadge
                        label={estadoInfo.label}
                        color={estadoInfo.color}
                      />
                    </TableCell>
                    <TableCell className="tabular-nums text-muted-foreground">
                      {formatFecha(lead.cita_fecha_hora)}
                    </TableCell>
                    <TableCell>
                      {lead.telegram_chat_id ? (
                        <span className="inline-flex items-center gap-1 text-xs text-success">
                          <BadgeCheck className="h-3.5 w-3.5" />
                          Vinculado
                        </span>
                      ) : (
                        (() => {
                          const link = buildTelegramDeepLink(lead.id);
                          return link ? (
                            <CopiarLinkButton link={link} />
                          ) : (
                            <span className="text-xs text-muted-foreground">—</span>
                          );
                        })()
                      )}
                    </TableCell>
                    <TableCell className="tabular-nums text-muted-foreground">
                      {formatFecha(lead.actualizado_en)}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
