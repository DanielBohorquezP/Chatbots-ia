import { Users } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { LeadsTable } from "@/components/leads-table";
import { createClient } from "@/lib/supabase/server";

export default async function LeadsPage() {
  const supabase = await createClient();

  const [{ data: leads }, { data: campanas }] = await Promise.all([
    supabase
      .from("leads")
      .select(
        "id, nombre, empresa, telefono, estado, modo, campana_id, actualizado_en"
      )
      .order("actualizado_en", { ascending: false }),
    supabase.from("campanas").select("id, nombre").order("nombre"),
  ]);

  const hayLeads = (leads?.length ?? 0) > 0;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-foreground">
          Leads
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Consulta el estado y la conversación de cada lead.
        </p>
      </div>

      {!hayLeads ? (
        <EmptyState
          icon={Users}
          title="Todavía no hay leads"
          description="Crea una campaña y carga un Excel de leads para verlos aquí."
        />
      ) : (
        <LeadsTable leads={leads!} campanas={campanas ?? []} />
      )}
    </div>
  );
}
