import { cn } from "@/lib/utils";
import {
  ESTADO_CONFIG,
  ESTADO_ORDER,
  ESTADO_SOLID_CLASSES,
} from "@/lib/estado-config";

export function EstadoBreakdown({
  conteos,
  total,
}: {
  conteos: Record<string, number>;
  total: number;
}) {
  return (
    <div className="flex flex-1 flex-col gap-2.5">
      {ESTADO_ORDER.map((estado) => {
        const info = ESTADO_CONFIG[estado];
        const count = conteos[estado] ?? 0;
        const pct = total > 0 ? (count / total) * 100 : 0;
        return (
          <div key={estado} className="flex items-center gap-2 text-sm">
            <span
              className={cn(
                "h-2 w-2 shrink-0 rounded-full",
                ESTADO_SOLID_CLASSES[info.color]
              )}
            />
            <span className="truncate text-muted-foreground">
              {info.label}
            </span>
            <span className="ml-auto shrink-0 font-mono text-sm font-medium tabular-nums text-foreground">
              {count}{" "}
              <span className="text-muted-foreground">({pct.toFixed(0)}%)</span>
            </span>
          </div>
        );
      })}
    </div>
  );
}
