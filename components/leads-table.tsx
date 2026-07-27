"use client";

import { useMemo, useState } from "react";
import { Search, Bot, UserRound } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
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
import { ESTADO_CONFIG, ESTADO_ORDER } from "@/lib/estado-config";
import type { Database } from "@/lib/database.types";

type LeadRow = Pick<
  Database["public"]["Tables"]["leads"]["Row"],
  | "id"
  | "nombre"
  | "empresa"
  | "telefono"
  | "estado"
  | "modo"
  | "campana_id"
  | "actualizado_en"
>;

function formatFecha(fecha: string) {
  return new Intl.DateTimeFormat("es-CO", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(fecha));
}

export function LeadsTable({
  leads,
  campanas,
}: {
  leads: LeadRow[];
  campanas: { id: string; nombre: string }[];
}) {
  const [busqueda, setBusqueda] = useState("");
  const [estadoFiltro, setEstadoFiltro] = useState<string>("todos");
  const [campanaFiltro, setCampanaFiltro] = useState<string>("todas");

  const campanaPorId = useMemo(
    () => new Map(campanas.map((c) => [c.id, c.nombre])),
    [campanas]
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

    return leads.filter((lead) => {
      if (estadoFiltro !== "todos" && lead.estado !== estadoFiltro) {
        return false;
      }
      if (campanaFiltro !== "todas" && lead.campana_id !== campanaFiltro) {
        return false;
      }
      if (!query) return true;

      return (
        lead.nombre.toLowerCase().includes(query) ||
        (lead.empresa?.toLowerCase().includes(query) ?? false) ||
        lead.telefono.toLowerCase().includes(query)
      );
    });
  }, [leads, busqueda, estadoFiltro, campanaFiltro]);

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

      <p className="text-sm text-muted-foreground">
        {leadsFiltrados.length} de {leads.length}{" "}
        {leads.length === 1 ? "lead" : "leads"}
      </p>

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
                <TableHead>Modo</TableHead>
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
                    <TableCell className="font-mono text-sm text-foreground">
                      {lead.telefono}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {campanaPorId.get(lead.campana_id) ?? "—"}
                    </TableCell>
                    <TableCell>
                      <EstadoBadge
                        label={estadoInfo.label}
                        color={estadoInfo.color}
                      />
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className="gap-1 border-transparent bg-muted font-medium text-muted-foreground"
                      >
                        {lead.modo === "bot" ? (
                          <Bot className="h-3 w-3" />
                        ) : (
                          <UserRound className="h-3 w-3" />
                        )}
                        {lead.modo === "bot" ? "Bot" : "Manual"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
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
