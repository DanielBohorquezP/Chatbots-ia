import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  ESTADO_COLOR_CLASSES,
  ESTADO_SOLID_CLASSES,
  type EstadoColor,
} from "@/lib/estado-config";

export function EstadoBadge({
  label,
  color,
}: {
  label: string;
  color: EstadoColor;
}) {
  const classes = ESTADO_COLOR_CLASSES[color];

  return (
    <Badge
      variant="outline"
      className={cn("gap-1.5 border-transparent font-medium", classes.bg, classes.text)}
    >
      <span className={cn("h-2 w-2 shrink-0 rounded-full", ESTADO_SOLID_CLASSES[color])} />
      {label}
    </Badge>
  );
}
