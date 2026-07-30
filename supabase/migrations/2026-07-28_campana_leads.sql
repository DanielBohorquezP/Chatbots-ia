-- =========================================================
-- Migración: campana_leads (relación muchos-a-muchos lead <-> campaña)
-- Para pegar y ejecutar en el SQL Editor de Supabase, sobre la base ya
-- existente. No modifica ni borra nada de las tablas actuales: solo
-- agrega esta tabla nueva y la llena con el historial que ya tienes.
--
-- Por qué: hasta ahora un lead (leads.campana_id) solo podía pertenecer a
-- una campaña. Un lead es una persona única (identidad por
-- telegram_chat_id) que puede haber sido incluida en varias campañas de
-- outreach con el tiempo, así que la campaña deja de ser una columna del
-- lead y pasa a ser esta tabla de inscripciones.
--
-- leads.campana_id se conserva tal cual (representa la "campaña de
-- origen": la primera vez que esa persona apareció).
-- =========================================================

create table if not exists campana_leads (
  campana_id uuid not null references campanas(id) on delete cascade,
  lead_id uuid not null references leads(id) on delete cascade,
  enviado boolean not null default false,
  enviado_en timestamptz,
  agregado_en timestamptz not null default now(),
  primary key (campana_id, lead_id)
);

create index if not exists idx_campana_leads_lead on campana_leads (lead_id);
create index if not exists idx_campana_leads_campana on campana_leads (campana_id);

alter table campana_leads enable row level security;

drop policy if exists "Usuarios autenticados manejan campana_leads" on campana_leads;
create policy "Usuarios autenticados manejan campana_leads"
  on campana_leads for all using (auth.role() = 'authenticated');

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'campana_leads'
  ) then
    alter publication supabase_realtime add table campana_leads;
  end if;
end $$;

-- Backfill: vincula cada lead existente a su campaña de origen actual.
-- Seguro de correr más de una vez (on conflict do nothing).
insert into campana_leads (campana_id, lead_id, enviado, enviado_en, agregado_en)
select
  campana_id,
  id,
  (estado <> 'sin_contactar'),
  case when estado <> 'sin_contactar' then actualizado_en else null end,
  creado_en
from leads
on conflict (campana_id, lead_id) do nothing;
