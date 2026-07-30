-- =========================================================
-- Modelo de base de datos - DQC SAS
-- App web de campañas/leads + chatbot de agendamiento
-- Para pegar y ejecutar en el SQL Editor de Supabase
-- =========================================================

-- ---------------------------------------------------------
-- 1. PROFILES (extiende auth.users de Supabase)
-- ---------------------------------------------------------
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nombre text not null,
  email text not null,
  rol text not null default 'comercial' check (rol in ('comercial', 'admin')),
  creado_en timestamptz not null default now()
);

-- Crea el profile automáticamente cuando alguien se registra en Supabase Auth
create function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, nombre, email)
  values (new.id, coalesce(new.raw_user_meta_data->>'nombre', new.email), new.email);
  return new;
end;
$$ language plpgsql security definer set search_path = public, pg_temp;

-- Solo el trigger debe poder invocarla (evita llamadas RPC directas a una
-- función con privilegios elevados vía PostgREST).
revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();


-- ---------------------------------------------------------
-- 2. CAMPAÑAS
-- ---------------------------------------------------------
create table campanas (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  mensaje_plantilla text,
  archivo_origen text,
  estado text not null default 'borrador'
    check (estado in ('borrador', 'activa', 'pausada', 'finalizada')),
  creado_por uuid references profiles(id),
  creado_en timestamptz not null default now()
);


-- ---------------------------------------------------------
-- 3. LEADS
-- ---------------------------------------------------------
create table leads (
  id uuid primary key default gen_random_uuid(),
  campana_id uuid not null references campanas(id) on delete cascade,
  nombre text not null,
  empresa text,
  telefono text not null,
  estado text not null default 'sin_contactar'
    check (estado in (
      'sin_contactar',
      'contactado',
      'en_conversacion',
      'no_responde',
      'cita_agendada',
      'no_interesado_por_ahora',
      'opt_out'
    )),
  opt_out boolean not null default false,
  resumen_conversacion text,
  -- Sin unique: un mismo chat_id puede tener varios leads (uno por campaña,
  -- ver 5b. CAMPANA_LEADS y el organico del bot en `bohorquez`).
  telegram_chat_id text,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

create index idx_leads_campana on leads (campana_id);
create index idx_leads_estado on leads (estado);
create index idx_leads_telefono on leads (telefono);

-- Actualiza automáticamente actualizado_en en cada cambio
create function public.set_actualizado_en()
returns trigger as $$
begin
  new.actualizado_en = now();
  return new;
end;
$$ language plpgsql set search_path = public, pg_temp;

create trigger trg_leads_actualizado_en
  before update on leads
  for each row execute procedure public.set_actualizado_en();


-- ---------------------------------------------------------
-- 4. MENSAJES
-- ---------------------------------------------------------
create table mensajes (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references leads(id) on delete cascade,
  remitente text not null check (remitente in ('bot', 'lead', 'agente')),
  texto text not null,
  enviado_en timestamptz not null default now()
);

create index idx_mensajes_lead on mensajes (lead_id, enviado_en);


-- ---------------------------------------------------------
-- 5. CITAS
-- ---------------------------------------------------------
create table citas (
  id uuid primary key default gen_random_uuid(),
  -- Sin unique: un lead puede tener varias citas activas a la vez
  -- (multi-cita, ver `registrar_cita`/`getCitasActivasPorChatId` en el bot).
  lead_id uuid not null references leads(id) on delete cascade,
  fecha_hora timestamptz,
  link_calendly text,
  nombre_contacto text,
  google_event_id text,
  estado text not null default 'agendada'
    check (estado in ('agendada', 'cancelada', 'completada')),
  creado_en timestamptz not null default now()
);


-- ---------------------------------------------------------
-- 5b. CAMPANA_LEADS (relación muchos-a-muchos)
-- Un lead (persona) es una sola fila en `leads` para siempre (identidad
-- única por telegram_chat_id/conversación), pero puede haber sido incluido
-- en varias campañas de outreach a lo largo del tiempo. `leads.campana_id`
-- se conserva como "campaña de origen" (la primera vez que apareció), y
-- esta tabla es la fuente de verdad de en qué campañas está inscrito.
-- ---------------------------------------------------------
create table campana_leads (
  campana_id uuid not null references campanas(id) on delete cascade,
  lead_id uuid not null references leads(id) on delete cascade,
  enviado boolean not null default false,
  enviado_en timestamptz,
  agregado_en timestamptz not null default now(),
  primary key (campana_id, lead_id)
);

create index idx_campana_leads_lead on campana_leads (lead_id);
create index idx_campana_leads_campana on campana_leads (campana_id);


-- ---------------------------------------------------------
-- 6. SEGURIDAD (Row Level Security)
-- Versión simple para demo: cualquier usuario autenticado
-- del equipo comercial puede leer y escribir todo.
-- ---------------------------------------------------------
alter table profiles enable row level security;
alter table campanas enable row level security;
alter table leads enable row level security;
alter table mensajes enable row level security;
alter table citas enable row level security;
alter table campana_leads enable row level security;

create policy "Usuarios autenticados ven profiles"
  on profiles for select using (auth.role() = 'authenticated');

create policy "Usuarios autenticados manejan campañas"
  on campanas for all using (auth.role() = 'authenticated');

create policy "Usuarios autenticados manejan leads"
  on leads for all using (auth.role() = 'authenticated');

create policy "Usuarios autenticados manejan mensajes"
  on mensajes for all using (auth.role() = 'authenticated');

create policy "Usuarios autenticados manejan citas"
  on citas for all using (auth.role() = 'authenticated');

create policy "Usuarios autenticados manejan campana_leads"
  on campana_leads for all using (auth.role() = 'authenticated');

-- Nota: el servicio del bot debe conectarse con la service_role key
-- de Supabase, que ignora RLS - así no depende de estas políticas
-- para escribir mensajes/estados.


-- ---------------------------------------------------------
-- 7. REALTIME (para que el dashboard se actualice solo)
-- ---------------------------------------------------------
alter publication supabase_realtime add table leads;
alter publication supabase_realtime add table mensajes;
alter publication supabase_realtime add table citas;
alter publication supabase_realtime add table campana_leads;


-- ---------------------------------------------------------
-- 8. BACKFILL
-- Solo aplica si ya tenías leads antes de crear campana_leads: los vincula
-- a su campaña de origen (leads.campana_id) para no perder ese historial.
-- Es seguro correrlo de nuevo (on conflict do nothing).
-- ---------------------------------------------------------
insert into campana_leads (campana_id, lead_id, enviado, enviado_en, agregado_en)
select
  campana_id,
  id,
  (estado <> 'sin_contactar'),
  case when estado <> 'sin_contactar' then actualizado_en else null end,
  creado_en
from leads
on conflict (campana_id, lead_id) do nothing;


-- ---------------------------------------------------------
-- 9. MIGRACIÓN — columnas de integración con el chatbot de Telegram
-- Correr solo esto si la base de datos ya existe (no recrear las
-- tablas de arriba). El bot ya escribe/lee estas columnas en
-- producción; este bloque solo las deja documentadas en schema.sql.
--
-- Sin unique en telegram_chat_id/citas.lead_id: el bot soporta que un lead
-- esté en varias campañas y tenga varias citas activas a la vez (ver
-- 2026-07-29_multi_campana_multi_cita.sql para la migración de una base
-- que ya tenía esas constraints).
-- ---------------------------------------------------------
alter table leads add column if not exists telegram_chat_id text;
alter table citas add column if not exists nombre_contacto text;
alter table citas add column if not exists google_event_id text;
