import { DashboardMetrics } from "@/components/dashboard-metrics";
import { createClient } from "@/lib/supabase/server";

export default async function DashboardPage() {
  const supabase = await createClient();

  const [{ data: leads }, { data: campanas }, { data: citas }, { data: campanaLeads }] =
    await Promise.all([
      supabase.from("leads").select("id, estado, campana_id, creado_en"),
      supabase.from("campanas").select("id, nombre").order("creado_en", {
        ascending: false,
      }),
      supabase
        .from("citas")
        .select("id, fecha_hora, estado, leads(id, nombre, empresa, campana_id, campanas(nombre))")
        .order("creado_en", { ascending: false })
        .limit(8),
      supabase.from("campana_leads").select("campana_id, lead_id"),
    ]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-foreground">
          Dashboard
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Métricas de campañas y leads en tiempo real.
        </p>
      </div>

      <DashboardMetrics
        initialLeads={leads ?? []}
        campanas={campanas ?? []}
        citasRecientes={citas ?? []}
        initialCampanaLeads={campanaLeads ?? []}
      />
    </div>
  );
}
