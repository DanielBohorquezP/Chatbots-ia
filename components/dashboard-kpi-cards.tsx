import { Users, Send, CalendarCheck, Lock, type LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { ESTADO_COLOR_CLASSES, type EstadoColor } from "@/lib/estado-config";
import { cn } from "@/lib/utils";

function pct(n: number, total: number) {
  return total > 0 ? (n / total) * 100 : 0;
}

export function DashboardKpiCards({
  conteos,
  total,
}: {
  conteos: Record<string, number>;
  total: number;
}) {
  const contactados = total - (conteos.sin_contactar ?? 0);
  const citas = conteos.cita_agendada ?? 0;
  const optOut = conteos.opt_out ?? 0;

  const kpis: {
    label: string;
    value: string;
    sub: string;
    icon: LucideIcon;
    color: EstadoColor;
  }[] = [
    {
      label: "Total de leads",
      value: total.toLocaleString("es-CO"),
      sub: "en el filtro actual",
      icon: Users,
      color: "muted",
    },
    {
      label: "Tasa de contacto",
      value: `${pct(contactados, total).toFixed(1)}%`,
      sub: `${contactados} de ${total} contactados`,
      icon: Send,
      color: "primary",
    },
    {
      label: "Tasa de conversión a cita",
      value: `${pct(citas, total).toFixed(1)}%`,
      sub: `${citas} citas agendadas`,
      icon: CalendarCheck,
      color: "success",
    },
    {
      label: "Tasa de opt-out",
      value: `${pct(optOut, total).toFixed(1)}%`,
      sub: `${optOut} leads en opt-out`,
      icon: Lock,
      color: "destructive",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {kpis.map((kpi) => {
        const classes = ESTADO_COLOR_CLASSES[kpi.color];
        const Icon = kpi.icon;
        return (
          <Card key={kpi.label}>
            <CardContent className="flex flex-col gap-3">
              <div
                className={cn(
                  "flex h-9 w-9 items-center justify-center rounded-full",
                  classes.bg
                )}
              >
                <Icon className={cn("h-4 w-4", classes.text)} />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">{kpi.label}</p>
                <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-foreground">
                  {kpi.value}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {kpi.sub}
                </p>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
