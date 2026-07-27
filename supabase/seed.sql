-- =========================================================
-- Datos de demo - DQC SAS
-- Ejecutar DESPUÉS de schema.sql, en el SQL Editor de Supabase.
--
-- No crea usuarios ni profiles: para eso, regístrate primero
-- desde la app (pantalla de login -> "crear cuenta"). El trigger
-- handle_new_user() ya crea el profile automáticamente.
-- Las campañas de este seed quedan con creado_por = null, lo cual
-- es válido (columna nullable) y no afecta el dashboard.
-- =========================================================

-- ---------------------------------------------------------
-- Campañas
-- ---------------------------------------------------------
insert into campanas (id, nombre, mensaje_plantilla, archivo_origen, estado) values
  ('11111111-1111-1111-1111-111111111111', 'Campaña Julio - Pymes Bogotá', 'Hola {{nombre}}, te escribimos de DQC SAS...', 'leads_julio.xlsx', 'activa'),
  ('22222222-2222-2222-2222-222222222222', 'Campaña Referidos', 'Hola {{nombre}}, un contacto tuyo nos recomendó escribirte...', 'referidos.xlsx', 'borrador');

-- ---------------------------------------------------------
-- Leads (repartidos en distintos estados para poblar métricas)
-- ---------------------------------------------------------
insert into leads (id, campana_id, nombre, empresa, telefono, estado, modo, opt_out, resumen_conversacion) values
  ('a0000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'Laura Gómez', 'Textiles LG', '+573001112233', 'sin_contactar', 'bot', false, null),
  ('a0000000-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 'Carlos Ruiz', 'Ruiz & Asociados', '+573002223344', 'sin_contactar', 'bot', false, null),
  ('a0000000-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111', 'Mónica Pardo', 'Pardo Consultores', '+573003334455', 'contactado', 'bot', false, null),
  ('a0000000-0000-0000-0000-000000000004', '11111111-1111-1111-1111-111111111111', 'Andrés Torres', 'Torres Logística', '+573004445566', 'en_conversacion', 'bot', false, 'El lead preguntó por precios y horarios de atención.'),
  ('a0000000-0000-0000-0000-000000000005', '11111111-1111-1111-1111-111111111111', 'Diana Salcedo', 'Salcedo SAS', '+573005556677', 'en_conversacion', 'manual', false, 'Un comercial tomó control tras una pregunta técnica compleja.'),
  ('a0000000-0000-0000-0000-000000000006', '11111111-1111-1111-1111-111111111111', 'Jorge Herrera', 'Herrera y Cía', '+573006667788', 'no_responde', 'bot', false, null),
  ('a0000000-0000-0000-0000-000000000007', '11111111-1111-1111-1111-111111111111', 'Paola Nieto', 'Nieto Digital', '+573007778899', 'cita_agendada', 'bot', false, 'Lead interesado, se agendó cita vía Calendly.'),
  ('a0000000-0000-0000-0000-000000000008', '11111111-1111-1111-1111-111111111111', 'Ricardo Muñoz', 'Muñoz Ingeniería', '+573008889900', 'no_interesado_por_ahora', 'bot', false, 'El lead indicó que por ahora no está interesado.'),
  ('a0000000-0000-0000-0000-000000000009', '11111111-1111-1111-1111-111111111111', 'Sandra Beltrán', 'Beltrán Retail', '+573009990011', 'opt_out', 'bot', true, 'El lead pidió no ser contactado de nuevo.'),
  ('a0000000-0000-0000-0000-000000000010', '22222222-2222-2222-2222-222222222222', 'Felipe Cardona', 'Cardona Import', '+573010001122', 'sin_contactar', 'bot', false, null),
  ('a0000000-0000-0000-0000-000000000011', '22222222-2222-2222-2222-222222222222', 'Natalia Rojas', 'Rojas Studio', '+573011112233', 'sin_contactar', 'bot', false, null),
  ('a0000000-0000-0000-0000-000000000012', '22222222-2222-2222-2222-222222222222', 'Camilo Vargas', 'Vargas Tech', '+573012223344', 'contactado', 'bot', false, null),
  ('a0000000-0000-0000-0000-000000000013', '22222222-2222-2222-2222-222222222222', 'Alejandra Duarte', 'Duarte Marketing', '+573013334455', 'en_conversacion', 'bot', false, 'Preguntó por el proceso de agendamiento.'),
  ('a0000000-0000-0000-0000-000000000014', '22222222-2222-2222-2222-222222222222', 'Sebastián Peña', 'Peña Software', '+573014445566', 'cita_agendada', 'bot', false, 'Cita confirmada para revisar propuesta.'),
  ('a0000000-0000-0000-0000-000000000015', '22222222-2222-2222-2222-222222222222', 'Valentina Cortés', 'Cortés Diseño', '+573015556677', 'no_responde', 'bot', false, null);

-- ---------------------------------------------------------
-- Mensajes (historial de conversación para algunos leads)
-- ---------------------------------------------------------
insert into mensajes (lead_id, remitente, texto, enviado_en) values
  ('a0000000-0000-0000-0000-000000000004', 'bot', 'Hola Andrés, te escribimos de DQC SAS. ¿Tienes un momento?', now() - interval '2 hours'),
  ('a0000000-0000-0000-0000-000000000004', 'lead', 'Hola, sí, cuéntame de qué se trata.', now() - interval '1 hour 55 minutes'),
  ('a0000000-0000-0000-0000-000000000004', 'bot', 'Ofrecemos soluciones de logística para pymes. ¿Manejan actualmente algún proveedor?', now() - interval '1 hour 50 minutes'),
  ('a0000000-0000-0000-0000-000000000004', 'lead', '¿Cuánto cuesta el servicio y en qué horarios atienden?', now() - interval '1 hour 40 minutes'),

  ('a0000000-0000-0000-0000-000000000005', 'bot', 'Hola Diana, te escribimos de DQC SAS. ¿Tienes un momento?', now() - interval '3 hours'),
  ('a0000000-0000-0000-0000-000000000005', 'lead', 'Hola, cuéntame más.', now() - interval '2 hours 50 minutes'),
  ('a0000000-0000-0000-0000-000000000005', 'lead', 'Tengo una pregunta técnica sobre integración con mi ERP, ¿pueden ayudarme con eso específicamente?', now() - interval '2 hours 40 minutes'),
  ('a0000000-0000-0000-0000-000000000005', 'agente', 'Hola Diana, soy Daniel del equipo comercial. Con gusto te ayudo con esa integración, cuéntame qué ERP usas.', now() - interval '2 hours 30 minutes'),

  ('a0000000-0000-0000-0000-000000000007', 'bot', 'Hola Paola, te escribimos de DQC SAS. ¿Tienes un momento?', now() - interval '1 day'),
  ('a0000000-0000-0000-0000-000000000007', 'lead', 'Hola, sí, me interesa saber más.', now() - interval '23 hours'),
  ('a0000000-0000-0000-0000-000000000007', 'bot', 'Perfecto, te comparto el link para agendar una llamada: https://calendly.com/dqc-sas/demo', now() - interval '22 hours'),
  ('a0000000-0000-0000-0000-000000000007', 'lead', 'Listo, ya agendé para el jueves.', now() - interval '21 hours'),

  ('a0000000-0000-0000-0000-000000000009', 'bot', 'Hola Sandra, te escribimos de DQC SAS. ¿Tienes un momento?', now() - interval '2 days'),
  ('a0000000-0000-0000-0000-000000000009', 'lead', 'No me escribas más por favor.', now() - interval '2 days' + interval '10 minutes'),

  ('a0000000-0000-0000-0000-000000000014', 'bot', 'Hola Sebastián, te escribimos de DQC SAS. ¿Tienes un momento?', now() - interval '5 hours'),
  ('a0000000-0000-0000-0000-000000000014', 'lead', 'Claro, cuéntame.', now() - interval '4 hours 50 minutes'),
  ('a0000000-0000-0000-0000-000000000014', 'bot', 'Te comparto el link para agendar: https://calendly.com/dqc-sas/demo', now() - interval '4 hours 30 minutes'),
  ('a0000000-0000-0000-0000-000000000014', 'lead', 'Agendado, nos vemos.', now() - interval '4 hours');

-- ---------------------------------------------------------
-- Citas (para los leads en estado cita_agendada)
-- ---------------------------------------------------------
insert into citas (lead_id, fecha_hora, link_calendly, estado) values
  ('a0000000-0000-0000-0000-000000000007', now() + interval '3 days', 'https://calendly.com/dqc-sas/demo', 'agendada'),
  ('a0000000-0000-0000-0000-000000000014', now() + interval '2 days', 'https://calendly.com/dqc-sas/demo', 'agendada');
