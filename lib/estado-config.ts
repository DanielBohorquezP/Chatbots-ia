import {
  CircleDashed,
  Send,
  MessagesSquare,
  Clock,
  CalendarCheck,
  PauseCircle,
  Lock,
  type LucideIcon,
} from "lucide-react";
import type { EstadoCampana, EstadoCita, EstadoLead } from "@/lib/database.types";

export type EstadoColor = "muted" | "primary" | "warning" | "success" | "destructive";

interface EstadoInfo {
  label: string;
  icon: LucideIcon;
  color: EstadoColor;
}

export const ESTADO_ORDER: EstadoLead[] = [
  "sin_contactar",
  "contactado",
  "en_conversacion",
  "no_responde",
  "cita_agendada",
  "no_interesado_por_ahora",
  "opt_out",
];

export const ESTADO_CONFIG: Record<EstadoLead, EstadoInfo> = {
  sin_contactar: { label: "Sin contactar", icon: CircleDashed, color: "muted" },
  contactado: { label: "Contactado", icon: Send, color: "primary" },
  en_conversacion: {
    label: "En conversación",
    icon: MessagesSquare,
    color: "primary",
  },
  no_responde: { label: "Sin respuesta", icon: Clock, color: "warning" },
  cita_agendada: {
    label: "Cita agendada",
    icon: CalendarCheck,
    color: "success",
  },
  no_interesado_por_ahora: {
    label: "No interesado por ahora",
    icon: PauseCircle,
    color: "muted",
  },
  opt_out: { label: "Opt-out", icon: Lock, color: "destructive" },
};

export const CAMPANA_ESTADO_CONFIG: Record<
  EstadoCampana,
  { label: string; color: EstadoColor }
> = {
  borrador: { label: "Borrador", color: "muted" },
  activa: { label: "Activa", color: "success" },
  pausada: { label: "Pausada", color: "warning" },
  finalizada: { label: "Finalizada", color: "muted" },
};

export const ESTADO_COLOR_CLASSES: Record<EstadoColor, { bg: string; text: string }> = {
  muted: { bg: "bg-muted", text: "text-muted-foreground" },
  primary: { bg: "bg-secondary", text: "text-secondary-foreground" },
  warning: { bg: "bg-warning/10", text: "text-warning" },
  success: { bg: "bg-success/10", text: "text-success" },
  destructive: { bg: "bg-destructive/10", text: "text-destructive" },
};

// Colores sólidos (no tintados) para la barra de proporción y sus puntos de leyenda.
export const ESTADO_SOLID_CLASSES: Record<EstadoColor, string> = {
  muted: "bg-muted-foreground/50",
  primary: "bg-primary",
  warning: "bg-warning",
  success: "bg-success",
  destructive: "bg-destructive",
};

// Variables CSS reales (no clases Tailwind) para usar en fill/stroke de recharts.
// Al ser custom properties de :root/.dark, heredan el valor correcto en dark mode sin JS.
export const ESTADO_HEX_VARS: Record<EstadoColor, string> = {
  muted: "var(--muted-foreground)",
  primary: "var(--primary)",
  warning: "var(--warning)",
  success: "var(--success)",
  destructive: "var(--destructive)",
};

export const ESTADO_CITA_CONFIG: Record<EstadoCita, { label: string; color: EstadoColor }> = {
  agendada: { label: "Agendada", color: "success" },
  cancelada: { label: "Cancelada", color: "destructive" },
  completada: { label: "Completada", color: "primary" },
};
