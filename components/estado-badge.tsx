import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { ESTADO_COLOR_CLASSES, type EstadoColor } from "@/lib/estado-config";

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
      className={cn("border-transparent font-medium", classes.bg, classes.text)}
    >
      {label}
    </Badge>
  );
}
