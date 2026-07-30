-- =========================================================
-- Migración: habilitar multi-campaña y multi-cita por lead
-- Para pegar y ejecutar en el SQL Editor de Supabase, sobre la base ya
-- existente.
--
-- Por qué: leads.telegram_chat_id y citas.lead_id tenían constraints
-- unique que asumían "un lead = un chat_id" y "un lead = una cita activa".
-- Se decidió que un lead pueda estar en varias campañas (con su propio
-- lead por campaña cuando corresponde, ver comentarios en
-- obtenerOCrearLeadOrganico en el repo del bot) y tener varias citas
-- activas a la vez (ver registrar_cita / getCitasActivasPorChatId).
-- =========================================================

alter table citas drop constraint if exists citas_lead_id_key;
alter table leads drop constraint if exists leads_telegram_chat_id_key;
