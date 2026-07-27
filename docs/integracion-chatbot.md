# Contrato de integración — App web ↔ Chatbot (DQC SAS)

Este documento es para el equipo que construye el **chatbot** (Telegram inicialmente).
La app web y el chatbot **no se llaman entre sí directamente** — Supabase (Postgres) es
el único punto de contacto. Cada uno lee y escribe las mismas tablas.

## Conexión a Supabase

- El chatbot debe conectarse con la **`service_role key`** (no la `anon key`). Esta key
  ignora Row Level Security, así que el bot no depende de las políticas RLS pensadas
  para el frontend autenticado.
- Nunca expongas la `service_role key` en el frontend ni la subas a un repo público.

## Qué escribe el chatbot

| Tabla | Acción |
|---|---|
| `mensajes` | Insertar cada mensaje entrante (`remitente = 'lead'`) y saliente (`remitente = 'bot'`) |
| `leads.estado` | Actualizar según el punto de la conversación (`contactado`, `en_conversacion`, `no_responde`, `cita_agendada`, `no_interesado_por_ahora`, `opt_out`) |
| `leads.resumen_conversacion` | Actualizar cuando la conversación supere ~10 mensajes, para no mandar el historial completo a GPT-5-mini en cada turno |
| `citas` | Insertar cuando el lead confirme una cita (un lead = una cita activa vía `lead_id` único) |

## Reglas que el bot SIEMPRE debe respetar

1. **`leads.opt_out = true` → no enviar ningún mensaje más a ese lead.** Es el candado
   duro; se revisa antes de cualquier envío, sin importar el valor de `estado`.
2. **`leads.modo = 'manual'` → el bot no responde.** Un comercial tomó control desde la
   app web; el bot debe quedar en silencio hasta que `modo` vuelva a `'bot'`.
3. Cuando un lead pida no ser contactado más, actualizar **ambos** campos juntos:
   `opt_out = true` y `estado = 'opt_out'` (deben quedar sincronizados).
4. Al iniciar conversación con un lead, actualizar su `estado` a `contactado` (o el que
   corresponda) para que el dashboard refleje el avance en tiempo real.

## Contexto para GPT-5-mini (ahorro de tokens)

No se envía la tabla `mensajes` completa en cada turno. Usar:
- `leads.resumen_conversacion` (resumen corriente), más
- los últimos 6-8 mensajes de `mensajes` (ventana deslizante, ordenados por `enviado_en`)

## Nota sobre Telegram (canal inicial, en vez de WhatsApp/YCloud)

La app web **no cambia** por usar Telegram en vez de WhatsApp. Ahora mismo el esquema
no tiene una columna para el identificador de chat de Telegram. Cuando el equipo del
bot defina cómo vincular un `lead` de la base de datos con su chat de Telegram
(por ejemplo, un deep link `t.me/<bot>?start=<lead_id>` que el lead abre y el bot cruza
con `leads.id`), probablemente necesiten agregar una columna como
`leads.telegram_chat_id` — es un cambio de esquema aislado, coordinar con quien mantiene
`supabase/schema.sql` en este repo antes de aplicarlo en producción.

## Puntos de integración pendientes en la app web

Estos botones de la app web, por ahora, **solo actualizan Supabase** (no llaman a
ningún servicio del bot todavía):

- **"Lanzar campaña"** (pantalla Campañas): cambia `campanas.estado = 'activa'` y los
  leads de esa campaña de `sin_contactar` a `contactado`. Cuando el bot exista, este es
  el punto donde la app debería disparar el envío real (vía Edge Function o llamada
  directa a un endpoint del bot).
- **"Enviar mensaje manual"** (detalle de lead, con `modo = 'manual'`): inserta en
  `mensajes` con `remitente = 'agente'`. Cuando el bot exista y controle el canal de
  salida (Telegram), este es el punto donde la app debería notificarle que hay un
  mensaje pendiente de reenviar al lead por el canal real.

Mientras no exista el servicio del bot, ambos flujos son consistentes por sí solos
(quedan reflejados en la base de datos) pero no producen un envío real al lead.

## Endpoints sugeridos del lado del bot (referencia, del plan original del chatbot)

No implementados por la app web, pero documentados aquí para que el equipo del bot
sepa qué se espera exponer eventualmente:

| Endpoint | Método | Uso |
|---|---|---|
| `/webhooks/telegram` (o `ycloud` si se migra a WhatsApp) | POST | Recibe mensajes entrantes |
| `/campaigns/:id/start` | POST | Dispara el envío inicial a todos los leads de una campaña |
| `/leads/:id/send-message` | POST | Envía un mensaje manual cuando un comercial toma control |
| `/health` | GET | Health check |
