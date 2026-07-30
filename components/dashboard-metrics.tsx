"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DashboardKpiCards } from "@/components/dashboard-kpi-cards";
import { DashboardEstadoChart } from "@/components/dashboard-estado-chart";
import { DashboardCampanaChart } from "@/components/dashboard-campana-chart";
import { DashboardTendenciaChart } from "@/components/dashboard-tendencia-chart";
import {
  DashboardCitasRecientes,
  type CitaConLead,
} from "@/components/dashboard-citas-recientes";
import { createClient } from "@/lib/supabase/client";
import { ESTADO_ORDER } from "@/lib/estado-config";
import type { Database } from "@/lib/database.types";

type LeadRow = Pick<
  Database["public"]["Tables"]["leads"]["Row"],
  "id" | "estado" | "campana_id" | "creado_en"
>;

type CampanaLeadRow = Pick<
  Database["public"]["Tables"]["campana_leads"]["Row"],
  "campana_id" | "lead_id"
>;

export function DashboardMetrics({
  initialLeads,
  campanas,
  citasRecientes,
  initialCampanaLeads,
}: {
  initialLeads: LeadRow[];
  campanas: { id: string; nombre: string }[];
  citasRecientes: CitaConLead[];
  initialCampanaLeads: CampanaLeadRow[];
}) {
  const [leads, setLeads] = useState<LeadRow[]>(initialLeads);
  const [campanaLeads, setCampanaLeads] = useState<CampanaLeadRow[]>(initialCampanaLeads);
  const [campanaId, setCampanaId] = useState<string>("todas");

  useEffect(() => {
    const supabase = createClient();

    const channel = supabase
      .channel("dashboard-leads-changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "leads" },
        (payload) => {
          setLeads((current) => {
            if (payload.eventType === "DELETE") {
              const oldId = (payload.old as { id?: string }).id;
              return current.filter((lead) => lead.id !== oldId);
            }

            const row = payload.new as LeadRow;
            const exists = current.some((lead) => lead.id === row.id);
            const next: LeadRow = {
              id: row.id,
              estado: row.estado,
              campana_id: row.campana_id,
              creado_en: row.creado_en,
            };

            if (exists) {
              return current.map((lead) => (lead.id === row.id ? next : lead));
            }

            return [...current, next];
          });
        }
      )
      // Un lead puede estar en varias campañas (campana_leads); hay que
      // seguir esos cambios en vivo también para que el filtro por campaña
      // y la gráfica "Leads por campaña" no queden desactualizados.
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "campana_leads" },
        (payload) => {
          setCampanaLeads((current) => {
            if (payload.eventType === "DELETE") {
              const old = payload.old as { campana_id?: string; lead_id?: string };
              return current.filter(
                (v) => !(v.campana_id === old.campana_id && v.lead_id === old.lead_id)
              );
            }

            const row = payload.new as CampanaLeadRow;
            const exists = current.some(
              (v) => v.campana_id === row.campana_id && v.lead_id === row.lead_id
            );
            if (exists) return current;
            return [...current, { campana_id: row.campana_id, lead_id: row.lead_id }];
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const campanaIdsPorLead = useMemo(() => {
    const map = new Map<string, Set<string>>();
    for (const vinculo of campanaLeads) {
      const actuales = map.get(vinculo.lead_id) ?? new Set<string>();
      actuales.add(vinculo.campana_id);
      map.set(vinculo.lead_id, actuales);
    }
    return map;
  }, [campanaLeads]);

  const leadsFiltrados = useMemo(() => {
    if (campanaId === "todas") return leads;
    return leads.filter((lead) => campanaIdsPorLead.get(lead.id)?.has(campanaId));
  }, [leads, campanaId, campanaIdsPorLead]);

  const selectItems = useMemo(() => {
    const items: Record<string, string> = { todas: "Todas las campañas" };
    for (const campana of campanas) {
      items[campana.id] = campana.nombre;
    }
    return items;
  }, [campanas]);

  const conteos = useMemo(() => {
    const base = Object.fromEntries(
      ESTADO_ORDER.map((estado) => [estado, 0])
    ) as Record<string, number>;

    for (const lead of leadsFiltrados) {
      base[lead.estado] = (base[lead.estado] ?? 0) + 1;
    }

    return base;
  }, [leadsFiltrados]);

  const citasFiltradas = useMemo(() => {
    if (campanaId === "todas") return citasRecientes;
    return citasRecientes.filter((c) => {
      const leadId = c.leads?.id;
      if (!leadId) return false;
      return campanaIdsPorLead.get(leadId)?.has(campanaId) ?? false;
    });
  }, [citasRecientes, campanaId, campanaIdsPorLead]);

  const contexto =
    campanaId === "todas"
      ? `en ${campanas.length} ${campanas.length === 1 ? "campaña" : "campañas"}`
      : `en ${selectItems[campanaId] ?? "esta campaña"}`;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-success" />
          </span>
          <p className="text-sm text-muted-foreground">
            Datos en tiempo real · {leadsFiltrados.length} leads {contexto}
          </p>
        </div>

        <Select
          items={selectItems}
          value={campanaId}
          onValueChange={(v) => setCampanaId(v ?? "todas")}
        >
          <SelectTrigger className="w-full sm:w-56">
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

      <DashboardKpiCards conteos={conteos} total={leadsFiltrados.length} />

      <div className="grid gap-6 lg:grid-cols-2">
        <DashboardEstadoChart conteos={conteos} total={leadsFiltrados.length} />
        <DashboardTendenciaChart leads={leadsFiltrados} />
      </div>

      {campanas.length >= 2 && (
        <DashboardCampanaChart leads={leads} campanas={campanas} campanaLeads={campanaLeads} />
      )}

      <DashboardCitasRecientes citas={citasFiltradas} />
    </div>
  );
}
