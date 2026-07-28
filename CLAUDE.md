# DQC SAS — App web de campañas y leads

## Qué es este repositorio

Este repositorio contiene **únicamente la aplicación web (dashboard) y la base de datos** de un sistema de agendamiento de citas comerciales por chatbot para DQC SAS. **No contiene el chatbot** — lo desarrolla otro equipo, en un servicio aparte, empaquetado en Docker. Supabase (Postgres) es el único punto de contacto entre ambos: ninguno llama directamente al otro.

El seguimiento de tareas por área (frontend / backend / integraciones) vive en [TASKS.md](TASKS.md). Léelo al empezar cualquier sesión de trabajo para saber qué sigue.

## Qué hace la app

El equipo comercial de DQC SAS usa el dashboard para:
- Autenticarse.
- Crear campañas cargando leads desde un archivo Excel.
- Ver métricas en tiempo real (cuántos leads en cada estado).
- Filtrar y buscar leads.
- Ver el historial de conversación de cada lead (la lleva siempre el chatbot, de principio a fin, incluido el agendamiento de la cita — no hay modo manual).

El chatbot (Telegram, por otro equipo) conversa con los leads, actualiza sus estados y agenda citas vía Calendly — todo escribiendo directamente en Supabase.

## Stack técnico

- **Frontend**: Next.js **15.5.21** (App Router, fijado — no 16, ver nota abajo) + TypeScript + Tailwind CSS v4 + shadcn/ui (base Base UI, no Radix — ver nota abajo). UI en español.
- **Backend de datos**: Supabase (Postgres + Auth + API autogenerada + Realtime). Sin backend propio para el CRUD del dashboard — el frontend habla directo con Supabase.
- **Hosting**: Vercel, deploy automático por push.
- **Excel**: parseo client-side con `xlsx` (SheetJS).
- **Chatbot (fuera de este repo)**: servicio en Docker, Telegram (inicialmente, en vez de WhatsApp/YCloud, por comodidad), GPT-5-mini, Calendly (link fijo).

## Notas técnicas importantes (leer antes de tocar UI o tipos)

- **Next.js está fijado en 15.5.21, no en `latest`.** Next 16 introdujo breaking changes (Turbopack por defecto, `middleware.ts` renombrado a `proxy.ts`, `cookies()`/`params`/`searchParams` async obligatorios). Si en algún momento se actualiza a Next 16, hay que migrar `middleware.ts` → `proxy.ts` (`export function proxy` en vez de `middleware`) y revisar todo uso de APIs async.
- **shadcn/ui en este proyecto usa [Base UI](https://base-ui.com), no Radix** (`components.json` → `"style": "base-nova"`). Esto cambia la API de composición:
  - El patrón `asChild` de Radix **no existe aquí**. Para pasar un elemento personalizado a un trigger (`SheetTrigger`, `DropdownMenuTrigger`, `DialogTrigger`, etc.) se usa `render={<Componente />}` y los children del trigger son el contenido interno. Ejemplo real en [components/mobile-nav.tsx](components/mobile-nav.tsx) y [components/user-menu.tsx](components/user-menu.tsx). Usar `asChild` produce un `<button>` anidado dentro de otro `<button>` y errores de hidratación.
  - `DropdownMenuLabel` (`Menu.GroupLabel` de Base UI) **crashea en runtime** si no está envuelto en `DropdownMenuGroup`. Si se necesita un encabezado suelto dentro de un dropdown (como en `UserMenu`), usar un `<div>` con las mismas clases en vez de `DropdownMenuLabel`.
  - Antes de usar cualquier primitivo compuesto nuevo de shadcn (Select, Combobox, Popover, etc.), revisar su archivo en `components/ui/` para confirmar el patrón de composición — puede diferir de lo que dicen los docs/ejemplos genéricos de shadcn (que suelen asumir Radix).
  - `<Select>` (Base UI) con `value`/`onValueChange` controlado **no muestra la etiqueta del item seleccionado** a menos que se le pase `items={Record<string, ReactNode>}` (mapa value→label) al `<Select>` raíz — sin eso, `<SelectValue>` renderiza el `value` crudo (ej. un UUID). Ver ejemplo en [components/dashboard-metrics.tsx](components/dashboard-metrics.tsx). También, `onValueChange` recibe `(value, eventDetails)` y `value` puede ser `null`.
- **No correr `npm run build` con `npm run dev` activo al mismo tiempo.** Next.js 15 no separa las carpetas de salida de dev y build (eso solo existe en Next 16) — ambos procesos escriben a `.next/` y lo corrompen, causando `Internal Server Error` y errores `ENOENT ...buildManifest.js.tmp...` en el dev server. Si pasa: parar el dev server, `rm -rf .next`, reiniciar.
- **`lib/database.types.ts` es manuscrito** (no generado por `supabase gen types`). Debe tener la forma completa que exige `@supabase/postgrest-js`: cada tabla necesita `Relationships: [...]` (aunque sea `[]`), y el schema `public` necesita `Views`, `Functions`, `Enums`, `CompositeTypes` (aunque sean `Record<string, never>`). Si falta alguno de estos, `npm run build` falla con errores de tipo `never` en cualquier `.from(tabla).select(...)`, aunque `npm run dev` no lo detecte. **Siempre correr `npm run build` antes de dar por cerrada una tarea de tipos/datos.**
- **El logo es un placeholder**: [components/logo.tsx](components/logo.tsx) es un wordmark propio en SVG (frasco + "DQC") usando el rojo de marca `#dc1f2e`, no el archivo oficial del logo. Sustituir por el PNG/SVG real cuando el usuario lo comparta.

## Arquitectura

```
┌─────────────────┐         ┌──────────────────┐         ┌─────────────────────┐
│   App web        │  RLS    │                    │ service_ │   Chatbot (Docker)   │
│   (Next.js /     │◄───────►│  Supabase Postgres │◄────────►│   (otro equipo,      │
│   Vercel)         │  anon   │  (única fuente     │  role    │   Telegram + GPT)     │
│                    │  key    │  de verdad)        │  key     │                       │
└─────────────────┘         └──────────────────┘         └─────────────────────┘
```

- El **frontend** usa la `anon key` y respeta siempre RLS (Row Level Security).
- El **chatbot** usa la `service_role key`, que ignora RLS.
- Ninguno conoce URLs ni credenciales del otro — todo pasa por las tablas de Supabase.
- Las tablas `leads`, `mensajes` y `citas` están en la publicación `supabase_realtime`, así que el dashboard se actualiza solo cuando el bot escribe, sin recargar.

## Modelo de datos

Fuente de verdad: [supabase/schema.sql](supabase/schema.sql). Resumen:

| Tabla | Qué es |
|---|---|
| `profiles` | Extiende `auth.users` con nombre/rol del comercial. Se crea sola vía trigger al registrarse. |
| `campanas` | Agrupa leads contactados con el mismo mensaje inicial. `estado`: `borrador`, `activa`, `pausada`, `finalizada`. |
| `leads` | Núcleo del sistema — una persona/empresa contactada. `estado` va desde `sin_contactar` hasta `cita_agendada`, `no_interesado_por_ahora` u `opt_out`. Siempre responde el chatbot, no hay modo manual. |
| `mensajes` | Historial de conversación de cada lead (`remitente`: `bot`, `lead` o `agente`). |
| `citas` | Reuniones agendadas vía Calendly (un lead = una cita activa). |

Relaciones: una campaña tiene muchos leads; un lead tiene muchos mensajes y máximo una cita.

### Reglas de negocio clave

1. **`leads.opt_out = true` es el candado duro**: si es `true`, no se le envía ningún mensaje más, sin importar `estado`. Cuando un lead pide no ser contactado, hay que actualizar `opt_out = true` **y** `estado = 'opt_out'` juntos — deben quedar sincronizados.
2. **No existe modo manual**: el chatbot siempre maneja la conversación completa, incluido el agendamiento de la cita. La app web nunca toma control ni envía mensajes en nombre de un comercial.
3. **`leads.resumen_conversacion`** existe para que el chatbot no tenga que mandar todo el historial a GPT-5-mini en cada turno — usa el resumen + los últimos 6-8 mensajes (ventana deslizante). La app web no genera este resumen, solo lo puede mostrar de solo lectura.
4. La carga de campaña espera un Excel con columnas `nombre`, `empresa`, `telefono` en la primera hoja. Los leads también se pueden cargar por Excel a una campaña existente desde la página de Leads.

### Seguridad (RLS)

Política simple para demo: cualquier usuario autenticado del equipo puede leer y escribir en todas las tablas (no hay multi-organización). Documentado en el propio `schema.sql`.

## Sistema de diseño

Definido en [app/globals.css](app/globals.css) como variables CSS (`:root`), consumidas por Tailwind v4 vía `@theme inline`. Blanco dominante + azul clínico accesible + rojo del logo (reservado, nunca como CTA primario).

| Token | Valor | Uso |
|---|---|---|
| `--background` | `#ffffff` | Fondo dominante |
| `--muted` / `--sidebar` | `#f3f9fd` | Wash azul clarito ambiente (sidebar, secciones) |
| `--primary` | `#0c7cb5` | Botones, links, nav activo |
| `--destructive` | `#dc1f2e` | Rojo de marca — logo, candado opt-out, acciones destructivas/alertas **solamente** |
| `--success` / `--warning` | `#159257` / `#b4700a` | Estados semánticos custom (badges de `leads.estado`) |
| `--foreground` / `--muted-foreground` | `#10202c` / `#5b7182` | Texto principal / secundario |

Tipografía: **Plus Jakarta Sans** (`font-heading`, para títulos/nav/botones) + **Inter** (`font-sans`, cuerpo/tablas/datos), cargadas vía `next/font` en `app/layout.tsx`. Estilo: minimalismo tipo Swiss (alto contraste, poco adorno) con esquinas suavemente redondeadas (`--radius: 0.625rem`).

## Decisiones de alcance ya tomadas (no volver a preguntar)

- **Telegram, no YCloud/WhatsApp**, para la primera versión del chatbot — por comodidad del equipo que lo construye.
- **"Lanzar campaña" es simulado en este repo**: solo cambia `estado` en Supabase (`sin_contactar → contactado`). No hay envío real ni vinculación lead↔chat de Telegram todavía — eso lo define el equipo del bot cuando implemente el flujo (probablemente agregando `leads.telegram_chat_id`, ver [docs/integracion-chatbot.md](docs/integracion-chatbot.md)).
- **Sin Edge Functions por ahora**: el botón "lanzar campaña" solo escribe en Supabase. La llamada real al servicio del chatbot se agrega cuando ese servicio exista (fuera de alcance de este repo por ahora).
- **Fuera de alcance para la demo**: multi-organización/roles avanzados, edición masiva de leads, reportes exportables.

## Estructura de carpetas

```
supabase/
  schema.sql          ← modelo de datos completo, pegar en SQL Editor de Supabase
  seed.sql             ← datos de demo (campañas, leads, mensajes, citas de ejemplo)
docs/
  integracion-chatbot.md  ← contrato para el equipo que construye el chatbot
app/
  layout.tsx            ← fuentes (Jakarta Sans + Inter), Toaster global
  globals.css            ← sistema de diseño (tokens de color, tipografía)
  login/page.tsx          ← login + registro (Supabase Auth)
  (dashboard)/            ← grupo de rutas protegido (guard vía middleware)
    layout.tsx              ← sidebar + header + user menu
    page.tsx                ← Dashboard (placeholder, F3 conecta métricas reales)
    campanas/page.tsx        ← Campañas (placeholder, F4)
    leads/page.tsx            ← Leads (placeholder, F5)
lib/
  supabase/{client,server,middleware}.ts  ← clientes Supabase (browser/server/middleware)
  database.types.ts                        ← tipos manuscritos del esquema (ver nota técnica arriba)
  utils.ts                                  ← helper `cn` de shadcn
components/
  logo.tsx                 ← wordmark DQC (placeholder, ver nota técnica arriba)
  dashboard-sidebar.tsx      ← contenido de nav compartido (desktop + mobile Sheet)
  mobile-nav.tsx              ← trigger + Sheet de navegación móvil
  user-menu.tsx                ← dropdown de usuario + cerrar sesión
  empty-state.tsx                ← estado vacío reusable para páginas placeholder
  ui/                              ← componentes shadcn/ui (Base UI)
middleware.ts             ← guard de sesión (redirige a /login sin sesión y viceversa)
.claude/launch.json         ← config para levantar el dev server con el skill `run`
TASKS.md                     ← tablero de tareas por área (frontend/backend/integraciones)
CLAUDE.md                     ← este archivo
```

## Variables de entorno

Frontend (Vercel / `.env.local`):
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `NEXT_PUBLIC_TELEGRAM_BOT_USERNAME` — `@username` del bot (sin `@`), dato público. Se usa en [lib/telegram.ts](lib/telegram.ts) para armar el deep link `t.me/<username>?start=<lead_id>` que vincula un lead con su chat de Telegram (ver [docs/integracion-chatbot.md](docs/integracion-chatbot.md)).

**Nunca** poner la `service_role key` en este repo — es exclusiva del servicio del chatbot.

## Documentos relacionados

- [TASKS.md](TASKS.md) — tareas pendientes por área, con estado.
- [docs/integracion-chatbot.md](docs/integracion-chatbot.md) — todo lo que el equipo del chatbot necesita saber para integrarse con esta base de datos.

## Idioma y convenciones

- UI, nombres de campos de BD, commits y comentarios: **español**.
- Nombres de tablas/columnas en `snake_case` en español (ya fijado en `schema.sql`, no renombrar).
- Preferir componentes de shadcn/ui existentes antes de crear componentes propios desde cero.
