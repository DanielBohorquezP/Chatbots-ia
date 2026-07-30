import { Megaphone } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { EstadoBadge } from "@/components/estado-badge";
import { NuevaCampanaDialog } from "@/components/nueva-campana-dialog";
import { LanzarCampanaButton } from "@/components/lanzar-campana-button";
import { CampanaAcciones } from "@/components/campana-acciones";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CAMPANA_ESTADO_CONFIG } from "@/lib/estado-config";
import { createClient } from "@/lib/supabase/server";

function formatFecha(fecha: string) {
  return new Intl.DateTimeFormat("es-CO", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(fecha));
}

export default async function CampanasPage() {
  const supabase = await createClient();

  const [
    {
      data: { user },
    },
    { data: campanas },
    { data: profiles },
    { data: campanaLeads },
  ] = await Promise.all([
    supabase.auth.getUser(),
    supabase
      .from("campanas")
      .select(
        "id, nombre, mensaje_plantilla, archivo_origen, estado, creado_por, creado_en"
      )
      .order("creado_en", { ascending: false }),
    supabase.from("profiles").select("id, nombre"),
    supabase.from("campana_leads").select("campana_id, enviado"),
  ]);

  const nombrePorProfile = new Map(
    (profiles ?? []).map((profile) => [profile.id, profile.nombre])
  );

  const leadsPorCampana = new Map<string, number>();
  const pendientesPorCampana = new Map<string, number>();
  for (const vinculo of campanaLeads ?? []) {
    leadsPorCampana.set(
      vinculo.campana_id,
      (leadsPorCampana.get(vinculo.campana_id) ?? 0) + 1
    );
    if (!vinculo.enviado) {
      pendientesPorCampana.set(
        vinculo.campana_id,
        (pendientesPorCampana.get(vinculo.campana_id) ?? 0) + 1
      );
    }
  }

  const hayCampanas = (campanas?.length ?? 0) > 0;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold text-foreground">
            Campañas
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Crea campañas cargando leads desde Excel y lánzalas al chatbot.
          </p>
        </div>
        <NuevaCampanaDialog userId={user?.id ?? ""} />
      </div>

      {!hayCampanas ? (
        <EmptyState
          icon={Megaphone}
          title="Todavía no hay campañas"
          description="Crea la primera con el botón 'Nueva campaña': carga un Excel con tus leads y arranca en modo borrador."
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Campaña</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Leads</TableHead>
                <TableHead>Origen</TableHead>
                <TableHead>Creada por</TableHead>
                <TableHead>Fecha</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {campanas!.map((campana) => {
                const estadoInfo = CAMPANA_ESTADO_CONFIG[campana.estado];
                return (
                  <TableRow key={campana.id}>
                    <TableCell>
                      <p className="font-medium text-foreground">
                        {campana.nombre}
                      </p>
                      {campana.mensaje_plantilla && (
                        <p className="mt-0.5 max-w-xs truncate text-xs text-muted-foreground">
                          {campana.mensaje_plantilla}
                        </p>
                      )}
                    </TableCell>
                    <TableCell>
                      <EstadoBadge
                        label={estadoInfo.label}
                        color={estadoInfo.color}
                      />
                    </TableCell>
                    <TableCell className="tabular-nums text-foreground">
                      {leadsPorCampana.get(campana.id) ?? 0}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {campana.archivo_origen ?? "—"}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {campana.creado_por
                        ? nombrePorProfile.get(campana.creado_por) ??
                          "Equipo comercial"
                        : "Equipo comercial"}
                    </TableCell>
                    <TableCell className="tabular-nums text-muted-foreground">
                      {formatFecha(campana.creado_en)}
                    </TableCell>
                    <TableCell className="text-right">
                      {campana.estado === "borrador" ? (
                        <div className="flex justify-end">
                          <LanzarCampanaButton
                            campanaId={campana.id}
                            campanaNombre={campana.nombre}
                            leadsPendientes={
                              pendientesPorCampana.get(campana.id) ?? 0
                            }
                          />
                        </div>
                      ) : (
                        <CampanaAcciones
                          campanaId={campana.id}
                          campanaNombre={campana.nombre}
                          estado={campana.estado}
                        />
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
