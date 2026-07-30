"use client";

import { useMemo, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardAction,
  CardContent,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuCheckboxItem,
  DropdownMenuSeparator,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { ChevronDownIcon } from "lucide-react";
import { ESTADO_CONFIG, ESTADO_ORDER, ESTADO_HEX_VARS } from "@/lib/estado-config";
import type { Database } from "@/lib/database.types";

const MAX_CAMPANAS_POR_DEFECTO = 5;

type LeadRow = Pick<Database["public"]["Tables"]["leads"]["Row"], "id" | "estado">;

type CampanaLeadRow = Pick<
  Database["public"]["Tables"]["campana_leads"]["Row"],
  "campana_id" | "lead_id"
>;

export function DashboardCampanaChart({
  leads,
  campanas,
  campanaLeads,
}: {
  leads: LeadRow[];
  campanas: { id: string; nombre: string }[];
  campanaLeads: CampanaLeadRow[];
}) {
  const estadoPorLead = new Map(leads.map((lead) => [lead.id, lead.estado]));

  const campanasPorTrafico = useMemo(() => {
    const conteos = new Map<string, number>();
    for (const vinculo of campanaLeads) {
      conteos.set(
        vinculo.campana_id,
        (conteos.get(vinculo.campana_id) ?? 0) + 1
      );
    }
    return [...campanas].sort(
      (a, b) => (conteos.get(b.id) ?? 0) - (conteos.get(a.id) ?? 0)
    );
  }, [campanaLeads, campanas]);

  const [seleccionadas, setSeleccionadas] = useState<string[]>(() =>
    campanasPorTrafico.slice(0, MAX_CAMPANAS_POR_DEFECTO).map((c) => c.id)
  );

  const campanasVisibles = campanas.filter((c) => seleccionadas.includes(c.id));

  const toggleCampana = (id: string) => {
    setSeleccionadas((current) =>
      current.includes(id)
        ? current.filter((c) => c !== id)
        : [...current, id]
    );
  };

  // Un lead que esté en varias campañas cuenta una vez por cada una: esta
  // gráfica compara volumen de inscripciones por campaña, no personas únicas.
  const data = campanasVisibles.map((campana) => {
    const row: Record<string, number | string> = { campana: campana.nombre };
    for (const estado of ESTADO_ORDER) row[estado] = 0;
    for (const vinculo of campanaLeads) {
      if (vinculo.campana_id !== campana.id) continue;
      const estado = estadoPorLead.get(vinculo.lead_id);
      if (!estado) continue;
      row[estado] = (row[estado] as number) + 1;
    }
    return row;
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Leads por campaña</CardTitle>
        <CardDescription>
          Comparativa de campañas seleccionadas por estado (no se filtra por
          campaña)
        </CardDescription>
        <CardAction>
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button variant="outline" size="sm">
                  Comparar campañas
                  <ChevronDownIcon />
                </Button>
              }
            />
            <DropdownMenuContent align="end" className="w-64">
              <DropdownMenuItem
                onClick={() =>
                  setSeleccionadas(
                    campanasPorTrafico
                      .slice(0, MAX_CAMPANAS_POR_DEFECTO)
                      .map((c) => c.id)
                  )
                }
              >
                Top {MAX_CAMPANAS_POR_DEFECTO} por tráfico
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setSeleccionadas(campanas.map((c) => c.id))}>
                Seleccionar todas
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              {campanasPorTrafico.map((campana) => (
                <DropdownMenuCheckboxItem
                  key={campana.id}
                  checked={seleccionadas.includes(campana.id)}
                  onCheckedChange={() => toggleCampana(campana.id)}
                  onSelect={(e) => e.preventDefault()}
                >
                  {campana.nombre}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </CardAction>
      </CardHeader>
      <CardContent className="h-80">
        {campanasVisibles.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
            Selecciona al menos una campaña para comparar
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} layout="vertical" margin={{ left: 8 }}>
              <CartesianGrid stroke="var(--border)" horizontal={false} />
              <XAxis
                type="number"
                allowDecimals={false}
                tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                dataKey="campana"
                type="category"
                width={120}
                tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "var(--popover)",
                  borderColor: "var(--border)",
                  borderRadius: "var(--radius-md)",
                  color: "var(--popover-foreground)",
                  fontSize: 12,
                }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              {ESTADO_ORDER.map((estado) => (
                <Bar
                  key={estado}
                  dataKey={estado}
                  stackId="a"
                  name={ESTADO_CONFIG[estado].label}
                  fill={ESTADO_HEX_VARS[ESTADO_CONFIG[estado].color]}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}
