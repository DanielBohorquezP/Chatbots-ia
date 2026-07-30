import { Users } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { LeadsTable } from "@/components/leads-table";
import { CargarLeadsDialog } from "@/components/cargar-leads-dialog";
import { createClient } from "@/lib/supabase/server";

export default async function LeadsPage() {
  const supabase = await createClient();

  const [{ data: leads }, { data: campanas }, { data: citas }, { data: campanaLeads }] =
    await Promise.all([
      supabase
        .from("leads")
        .select(
          "id, nombre, empresa, telefono, estado, campana_id, telegram_chat_id, creado_en, actualizado_en"
        )
        .order("actualizado_en", { ascending: false }),
      supabase
        .from("campanas")
        .select("id, nombre, creado_en, estado")
        .order("nombre"),
      supabase.from("citas").select("lead_id, fecha_hora"),
      supabase.from("campana_leads").select("campana_id, lead_id"),
    ]);

  const citaPorLead = new Map(
    (citas ?? []).map((cita) => [cita.lead_id, cita.fecha_hora])
  );
  const leadsConCita = (leads ?? []).map((lead) => ({
    ...lead,
    cita_fecha_hora: citaPorLead.get(lead.id) ?? null,
  }));

  const hayLeads = leadsConCita.length > 0;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold text-foreground">
            Leads
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Consulta el estado y la conversación de cada lead.
          </p>
        </div>
        <CargarLeadsDialog campanas={campanas ?? []} />
      </div>

      {!hayLeads ? (
        <EmptyState
          icon={Users}
          title="Todavía no hay leads"
          description="Crea una campaña y carga un Excel de leads para verlos aquí."
        />
      ) : (
        <LeadsTable
          leads={leadsConCita}
          campanas={campanas ?? []}
          campanaLeads={campanaLeads ?? []}
        />
      )}
    </div>
  );
}
