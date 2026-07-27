import { useEffect, useState } from "react";
import { CalendarCheck } from "lucide-react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { EstadoBadge } from "@/components/estado-badge";
import { EmptyState } from "@/components/empty-state";
import { ESTADO_CITA_CONFIG } from "@/lib/estado-config";
import { getInitials } from "@/lib/utils";
import type { Database } from "@/lib/database.types";

export type CitaConLead = Pick<
  Database["public"]["Tables"]["citas"]["Row"],
  "id" | "fecha_hora" | "estado"
> & {
  leads: {
    id: string;
    nombre: string;
    empresa: string | null;
    campana_id: string;
    campanas: { nombre: string } | null;
  } | null;
};

function formatFechaHora(fecha: string) {
  return new Intl.DateTimeFormat("es-CO", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(fecha));
}

export function DashboardCitasRecientes({ citas }: { citas: CitaConLead[] }) {
  // Igual que en DashboardTendenciaChart: Intl.DateTimeFormat con hora puede
  // formatear distinto entre Node (servidor) y el navegador y provocar un
  // mismatch de hidratación, así que la fecha/hora se muestra solo tras montar.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Últimas citas agendadas</CardTitle>
        <CardDescription>
          Los leads más recientes que agendaron cita comercial
        </CardDescription>
      </CardHeader>
      <CardContent>
        {citas.length === 0 ? (
          <EmptyState
            icon={CalendarCheck}
            title="Aún no hay citas agendadas"
            description="Cuando un lead agende una cita desde el chatbot, aparecerá aquí."
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Lead</TableHead>
                <TableHead>Campaña</TableHead>
                <TableHead>Fecha de la cita</TableHead>
                <TableHead>Estado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {citas.map((cita) => (
                <TableRow key={cita.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar size="sm">
                        <AvatarFallback>
                          {getInitials(cita.leads?.nombre ?? "?")}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium text-foreground">
                          {cita.leads?.nombre ?? "Lead eliminado"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {cita.leads?.empresa ?? "Sin empresa"}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {cita.leads?.campanas?.nombre ?? "—"}
                  </TableCell>
                  <TableCell className="tabular-nums text-muted-foreground">
                    {!mounted
                      ? null
                      : cita.fecha_hora
                        ? formatFechaHora(cita.fecha_hora)
                        : "Sin definir"}
                  </TableCell>
                  <TableCell>
                    <EstadoBadge
                      label={ESTADO_CITA_CONFIG[cita.estado].label}
                      color={ESTADO_CITA_CONFIG[cita.estado].color}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
