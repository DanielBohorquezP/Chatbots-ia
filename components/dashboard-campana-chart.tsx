"use client";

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
  CardContent,
} from "@/components/ui/card";
import { ESTADO_CONFIG, ESTADO_ORDER, ESTADO_HEX_VARS } from "@/lib/estado-config";
import type { Database } from "@/lib/database.types";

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

  // Un lead que esté en varias campañas cuenta una vez por cada una: esta
  // gráfica compara volumen de inscripciones por campaña, no personas únicas.
  const data = campanas.map((campana) => {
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
          Comparativa de todas las campañas por estado (no se filtra por
          campaña)
        </CardDescription>
      </CardHeader>
      <CardContent className="h-80">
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
      </CardContent>
    </Card>
  );
}
