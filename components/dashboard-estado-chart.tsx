"use client";

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { EstadoBreakdown } from "@/components/estado-breakdown";
import { ESTADO_CONFIG, ESTADO_ORDER, ESTADO_HEX_VARS } from "@/lib/estado-config";

export function DashboardEstadoChart({
  conteos,
  total,
}: {
  conteos: Record<string, number>;
  total: number;
}) {
  const data = ESTADO_ORDER.map((estado) => ({
    estado,
    label: ESTADO_CONFIG[estado].label,
    value: conteos[estado] ?? 0,
    color: ESTADO_HEX_VARS[ESTADO_CONFIG[estado].color],
  })).filter((d) => d.value > 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Distribución por estado</CardTitle>
        <CardDescription>
          Proporción de leads en cada etapa del embudo
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="relative h-52 w-full shrink-0 sm:h-48 sm:w-48">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                dataKey="value"
                nameKey="label"
                innerRadius={52}
                outerRadius={76}
                paddingAngle={2}
                strokeWidth={2}
                stroke="var(--card)"
              >
                {data.map((d) => (
                  <Cell key={d.estado} fill={d.color} />
                ))}
              </Pie>
              <Tooltip
                formatter={(value, name) => [
                  `${value} (${total > 0 ? ((Number(value) / total) * 100).toFixed(1) : 0}%)`,
                  name,
                ]}
                contentStyle={{
                  backgroundColor: "var(--popover)",
                  borderColor: "var(--border)",
                  borderRadius: "var(--radius-md)",
                  color: "var(--popover-foreground)",
                  fontSize: 12,
                }}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-mono text-2xl font-bold tabular-nums text-foreground">
              {total}
            </span>
            <span className="text-xs text-muted-foreground">leads</span>
          </div>
        </div>
        <EstadoBreakdown conteos={conteos} total={total} />
      </CardContent>
    </Card>
  );
}
