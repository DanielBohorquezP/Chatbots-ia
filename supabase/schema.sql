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
  telegram_chat_id text unique,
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
  lead_id uuid not null unique references leads(id) on delete cascade,
  fecha_hora timestamptz,
  link_calendly text,
  nombre_contacto text,
  google_event_id text,
  estado text not null default 'agendada'
    check (estado in ('agendada', 'cancelada', 'completada')),
  creado_en timestamptz not null default now()
);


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

-- Nota: el servicio del bot debe conectarse con la service_role key
-- de Supabase, que ignora RLS - así no depende de estas políticas
-- para escribir mensajes/estados.


-- ---------------------------------------------------------
-- 7. REALTIME (para que el dashboard se actualice solo)
-- ---------------------------------------------------------
alter publication supabase_realtime add table leads;
alter publication supabase_realtime add table mensajes;
alter publication supabase_realtime add table citas;


-- ---------------------------------------------------------
-- 8. MIGRACIÓN — columnas de integración con el chatbot de Telegram
-- Correr solo esto si la base de datos ya existe (no recrear las
-- tablas de arriba). El bot ya escribe/lee estas columnas en
-- producción; este bloque solo las deja documentadas en schema.sql.
-- ---------------------------------------------------------
alter table leads add column if not exists telegram_chat_id text unique;
alter table citas add column if not exists nombre_contacto text;
alter table citas add column if not exists google_event_id text;
