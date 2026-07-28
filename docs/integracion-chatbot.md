# Contrato de integración — App web ↔ Chatbot (DQC SAS)

Este documento es para el equipo que construye el **chatbot** (Telegram inicialmente).
La app web y el chatbot **no se llaman entre sí directamente** — Supabase (Postgres) es
el único punto de contacto. Cada uno lee y escribe las mismas tablas.

> **Actualización 2026-07-26**: se eliminó `leads.modo` (ya no existe la columna).
> El chatbot siempre gestiona la conversación de principio a fin, incluido el
> agendamiento de la cita — no hay modo manual ni toma de control por un comercial.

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
| `leads.telegram_chat_id` | Guardar el `chat_id` de Telegram al vincular el lead (ver sección de Telegram más abajo) |
| `leads.resumen_conversacion` | Actualizar cuando la conversación supere ~10 mensajes, para no mandar el historial completo a GPT-5-mini en cada turno |
| `citas` | Insertar cuando el lead confirme una cita (un lead = una cita activa vía `lead_id` único). Incluye `nombre_contacto` y `google_event_id` para el flujo de agendamiento directo por Google Meet (ver nota abajo) |

## Variables en `campanas.mensaje_plantilla`

Al crear una campaña, la app web deja que el comercial inserte variables tipo `{{nombre}}`
en el mensaje inicial (ej: `Hola {{nombre}}, te escribimos de DQC SAS...`). El bot debe
reemplazarlas antes de enviar el primer mensaje a cada lead:

| Variable | Se reemplaza por |
|---|---|
| `{{nombre}}` | `leads.nombre` |
| `{{empresa}}` | `leads.empresa` (si es `null`, usar un valor neutro o quitar la variable) |
| `{{fecha}}` | Fecha del día en que el bot envía el mensaje |

La app web no valida ni reemplaza estas variables — solo las inserta como texto plano en
`mensaje_plantilla`. Si el mensaje no tiene ninguna variable, se envía tal cual.

## Reglas que el bot SIEMPRE debe respetar

1. **`leads.opt_out = true` → no enviar ningún mensaje más a ese lead.** Es el candado
   duro; se revisa antes de cualquier envío, sin importar el valor de `estado`.
2. Cuando un lead pida no ser contactado más, actualizar **ambos** campos juntos:
   `opt_out = true` y `estado = 'opt_out'` (deben quedar sincronizados).
3. Al iniciar conversación con un lead, actualizar su `estado` a `contactado` (o el que
   corresponda) para que el dashboard refleje el avance en tiempo real.

## Contexto para GPT-5-mini (ahorro de tokens)

No se envía la tabla `mensajes` completa en cada turno. Usar:
- `leads.resumen_conversacion` (resumen corriente), más
- los últimos 6-8 mensajes de `mensajes` (ventana deslizante, ordenados por `enviado_en`)

## Vinculación lead ↔ chat de Telegram (ya implementado)

`leads.telegram_chat_id` (texto, `unique`, nullable) ya existe en el esquema y en
producción. La vinculación funciona por deep link: la app web genera, por lead,
`https://t.me/<bot>?start=<lead_id>` (helper `lib/telegram.ts`, variable de entorno
`NEXT_PUBLIC_TELEGRAM_BOT_USERNAME`). Al abrir ese link y presionar "Iniciar" en
Telegram, el bot recibe el `lead_id` como `startPayload`, guarda el `chat_id` en
`leads.telegram_chat_id` y envía el primer mensaje reemplazando las variables de
`campanas.mensaje_plantilla`.

**Restricción de la plataforma Telegram**: un bot no puede escribirle primero a un
usuario que nunca lo ha iniciado — no existe "envío frío" a un número de teléfono.
Por eso el flujo de campaña es: la app web marca los leads como `contactado` y
entrega el link de cada uno (botón "Lanzar campaña" y también un botón por lead en
la pantalla de Leads); alguien del equipo comercial comparte ese link con el lead
por otro canal (WhatsApp, SMS, en persona). El clic del lead es lo que dispara el
mensaje del bot — no hay ni necesita haber una llamada HTTP de la app web al bot.

## Nota sobre Google Meet / Calendly

El flujo de agendamiento del bot hoy usa **Google Calendar/Meet** directamente en el
chat (crea el evento, guarda `citas.google_event_id` y `citas.nombre_contacto`).
`citas.link_calendly` queda en `null` en ese flujo — Calendly solo se ofrece como
link estático alternativo en la conversación, sin integración por API.

## Puntos de integración de la app web

- **"Lanzar campaña"** (pantalla Campañas): cambia `campanas.estado = 'activa'`, los
  leads de esa campaña de `sin_contactar` a `contactado`, y muestra el link de
  Telegram de cada lead para compartir manualmente (ver sección de vinculación
  arriba). No hay ni se necesita una llamada HTTP al bot para esto.
- **Pantalla de Leads**: cada lead sin vincular muestra un botón para copiar su link
  de Telegram individual (reenvío puntual sin relanzar toda la campaña); si ya tiene
  `telegram_chat_id`, se muestra como "Vinculado".

## Fuera de alcance por ahora (fase futura)

No hay endpoint HTTP del bot ni Edge Function de la app web — no hacen falta para el
flujo de deep link. Si más adelante se necesita disparar acciones desde la app web
hacia el bot (ej. reenvíos masivos automáticos, integración con otro canal), esto
quedaría documentado aparte cuando se diseñe.
