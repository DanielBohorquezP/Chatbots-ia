"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { Database } from "@/lib/database.types";

type LeadRow = Pick<Database["public"]["Tables"]["leads"]["Row"], "creado_en">;

const DIAS = 14;

export function DashboardTendenciaChart({ leads }: { leads: LeadRow[] }) {
  // El cálculo depende de `new Date()` (día "hoy") y de Intl.DateTimeFormat,
  // que pueden diferir entre el render del servidor y el del navegador
  // (zona horaria/ICU) y provocar un mismatch de hidratación. Se calcula
  // solo en el cliente, después de montar, para evitarlo por completo.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const data = useMemo(() => {
    if (!mounted) return [];

    const hoy = new Date();
    const buckets = new Map<string, number>();
    for (let i = DIAS - 1; i >= 0; i--) {
      const d = new Date(hoy);
      d.setDate(d.getDate() - i);
      buckets.set(d.toISOString().slice(0, 10), 0);
    }
    for (const lead of leads) {
      const key = lead.creado_en.slice(0, 10);
      if (buckets.has(key)) buckets.set(key, (buckets.get(key) ?? 0) + 1);
    }
    const formato = new Intl.DateTimeFormat("es-CO", {
      day: "2-digit",
      month: "short",
    });
    return [...buckets.entries()].map(([fecha, count]) => ({
      fecha: formato.format(new Date(fecha)),
      count,
    }));
  }, [mounted, leads]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Leads captados por día</CardTitle>
        <CardDescription>
          Últimos {DIAS} días (según filtro de campaña activo)
        </CardDescription>
      </CardHeader>
      <CardContent className="h-60">
        {mounted ? (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data}>
              <defs>
                <linearGradient id="tendenciaFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="var(--primary)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="var(--border)" vertical={false} />
              <XAxis
                dataKey="fecha"
                tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                width={28}
                tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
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
              <Area
                type="monotone"
                dataKey="count"
                stroke="var(--primary)"
                fill="url(#tendenciaFill)"
                strokeWidth={2}
                name="Leads"
              />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <Skeleton className="h-full w-full" />
        )}
      </CardContent>
    </Card>
  );
}
