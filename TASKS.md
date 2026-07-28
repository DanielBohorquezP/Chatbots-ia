# Tareas — App web y BD (DQC SAS)

Tablero de trabajo dividido por área. Marcar `[x]` al completar. Este proyecto cubre **solo** app web + base de datos; el chatbot lo construye otro equipo (ver [docs/integracion-chatbot.md](docs/integracion-chatbot.md)).

Leyenda de estado: 🟢 hecho · 🟡 en progreso · ⚪ pendiente · 🔵 requiere acción del usuario (fuera de Claude Code)

---

## 1. Backend / Base de datos (Supabase)

| # | Tarea | Estado |
|---|---|---|
| B1 | Diseñar y escribir `supabase/schema.sql` (tablas, triggers, RLS, realtime) | 🟢 |
| B2 | Escribir `supabase/seed.sql` con datos de demo | 🟢 |
| B3 | Crear proyecto en supabase.com y compartir URL + `anon key` | 🟢 |
| B4 | Ejecutar `schema.sql` en el SQL Editor de Supabase | 🟢 |
| B5 | Ejecutar `seed.sql` en el SQL Editor de Supabase | 🟢 |
| B6 | Configurar Auth (desactivar "Confirm email") | 🟢 |
| B7 | Verificar que `leads`, `mensajes`, `citas` estén en la publicación `supabase_realtime` | 🟢 (3 tables confirmadas) |
| B8 | Generar/escribir tipos TypeScript del esquema (`lib/database.types.ts`) | 🟢 |
| B9 | Fix seguridad: `search_path` fijado en `handle_new_user`/`set_actualizado_en` + revoke EXECUTE público en `handle_new_user` (hallazgo del Security Advisor de Supabase) | 🟢 |

## 2. Frontend (Next.js en Vercel)

| # | Tarea | Estado |
|---|---|---|
| F1 | Scaffold Next.js (App Router, TS, Tailwind) + `git init` | 🟢 Next.js 15.5.21 (no 16, ver nota) |
| F1b | Sistema de diseño DQC: paleta azul/blanco/rojo, tipografías (Plus Jakarta Sans + Inter), wordmark SVG propio | 🟢 |
| F2 | Instalar y configurar shadcn/ui (button, card, table, badge, dialog, input, select, tabs, sonner, sheet, dropdown-menu, avatar, separator, skeleton) | 🟢 |
| F3 | Instalar `@supabase/supabase-js`, `@supabase/ssr`, `xlsx`; configurar `.env.local` / `.env.example` | 🟢 |
| F4 | Clientes Supabase (`lib/supabase/client.ts`, `server.ts`, `middleware.ts`) | 🟢 |
| F5 | Pantalla `/login` (email/contraseña, tabs iniciar sesión / crear cuenta) + redirect según sesión (middleware) | 🟢 |
| F6 | Layout de dashboard: sidebar (desktop) + Sheet (móvil), header con nombre de usuario (`profiles`) y cerrar sesión | 🟢 |
| F7 | Dashboard: tarjetas de métricas por `estado`, filtro por campaña | 🟢 |
| F8 | Realtime en dashboard (suscripción a `leads`) | 🟢 |
| F9 | Listado de campañas | 🟢 |
| F10 | Dialog "nueva campaña" con carga y preview de Excel (`xlsx`) + validación de columnas | 🟢 |
| F11 | Insert de campaña + insert masivo de leads desde Excel | 🟢 |
| F12 | Botón "lanzar campaña" (simulado: cambia estados en BD) | 🟢 |
| F13 | Pausar / finalizar campaña | 🟢 |
| F14 | Tabla de leads con filtros (estado, campaña) y búsqueda | 🟢 |
| F15 | Vista de detalle de lead: historial de mensajes tipo chat + realtime (solo lectura, sin toma de control) | ⚪ |
| F16 | ~~Toggle modo `bot`/`manual` + envío de mensaje manual~~ | ⚪ descartado — el chatbot siempre maneja la conversación, no existe modo manual |
| F17 | Sincronización opt-out (`opt_out` + `estado` juntos) | ⚪ |
| F18 | Conectar repo a Vercel, configurar env vars, deploy | ⚪ |
| F19 | Cargar leads por Excel a una campaña existente desde la página de Leads | 🟢 |
| F20 | Filtros de fecha en Leads (creación del lead, subida de campaña, fecha de cita) | 🟢 |
| F21 | Rediseño visual "panel de instrumento clínico" (tokens, chips estado, tabular-nums) + modo oscuro con toggle | 🟢 |
| F22 | Variables arrastrables ({{nombre}}, {{empresa}}, {{fecha}}) en el mensaje de "Nueva campaña" | 🟢 |
| F23 | Exportar a Excel la lista de leads filtrada (página Leads) | 🟢 |

## 3. Integraciones (App web ↔ Chatbot vía Supabase)

| # | Tarea | Estado |
|---|---|---|
| I1 | Documento de contrato de integración para el equipo del bot | 🟢 [docs/integracion-chatbot.md](docs/integracion-chatbot.md) |
| I2 | Columna `leads.telegram_chat_id` (el bot ya la usa en producción vía deep link `t.me/<bot>?start=<lead_id>`) | 🟢 agregada a `schema.sql`/`database.types.ts`, ya no bloqueada |
| I5 | Mostrar link de Telegram por lead (al lanzar campaña y en la pantalla de Leads) para compartirlo manualmente, dada la restricción de Telegram de no poder escribir primero | 🟢 `lib/telegram.ts`, `lanzar-campana-button.tsx`, `leads-table.tsx` |
| I3 | Prueba end-to-end: con el bot corriendo local (`npm start`), abrir el link generado y validar que el mensaje/estado/realtime se reflejan en el dashboard | ⚪ pendiente de correr manualmente |
| I4 | (Post-demo) Despliegue permanente del bot (Docker + host) y, si se necesita, endpoint HTTP/Edge Function para acciones iniciadas desde la app web | ⚪ fuera de alcance por ahora |

---

## Notas de estado (actualizar en cada sesión)

- **2026-07-26**: F21, F22 y F23 completados.
  - **F21 — Rediseño visual**: nueva dirección "panel de instrumento clínico" (líneas finas en vez de sombra flotante, tinta más rica `#0a1b26`, rampa `--primary-hover` real para botones, chips de estado con punto de color vía `ESTADO_SOLID_CLASSES`, `tabular-nums` en teléfonos/fechas). Mismas métricas del dashboard, sin cambios de datos — solo chrome. `.dark` en `globals.css` rediseñado de cero (antes eran grises por defecto de shadcn, nunca se aplicaban) y ahora tiene un toggle real: `ThemeProvider` (`next-themes`, `attribute="class"`) agregado en `app/layout.tsx`, control claro/oscuro en `components/user-menu.tsx`. Verificado en el navegador en ambos temas, sin warnings de hidratación, con las 4 tarjetas KPI mostrando exactamente los mismos valores que antes.
  - **F22 — Variables arrastrables**: en el diálogo "Nueva campaña", debajo del textarea de "Mensaje inicial", chips `Nombre`/`Empresa`/`Fecha` que se pueden arrastrar (drop nativo del navegador sobre el textarea) o clicar para insertar `{{variable}}` en la posición del cursor. Documentado en `docs/integracion-chatbot.md` qué debe reemplazar el bot por cada variable.
  - **F23 — Exportar a Excel**: botón junto al contador de resultados en `/leads` que exporta exactamente los leads que pasan los filtros activos (búsqueda, estado, campaña, rango de fecha) a un `.xlsx` (`leads-dqc-YYYY-MM-DD.xlsx`), reutilizando `xlsx` (ya dependencia del proyecto).
  - **Nota de proceso**: al correr `npm run build` con el dev server todavía activo se volvió a corromper `.next/` (el mismo problema ya documentado arriba) — se resolvió parando el server y borrando `.next/` antes de reconstruir. Recordar siempre detener el preview antes de `npm run build`.
- **2026-07-26**: F16 descartado, F19 y F20 completados. Cambio de alcance del usuario: **ya no existe modo manual** — el chatbot siempre maneja la conversación completa, incluido el agendamiento de la cita. Se eliminó `modo` de `supabase/schema.sql`, `supabase/seed.sql`, `lib/database.types.ts` (`ModoLead`, `Row`, `Insert`), `components/leads-table.tsx` (columna Modo + badge Bot/Manual), `app/(dashboard)/leads/page.tsx` (select) y `components/nueva-campana-dialog.tsx` (insert). Actualizados `docs/integracion-chatbot.md` (contrato con el equipo del bot) y `CLAUDE.md`.
  - **Pendiente de acción del usuario**: correr `ALTER TABLE leads DROP COLUMN modo;` en el SQL Editor de Supabase — la columna sigue existiendo en la BD real (con default `'bot'`), así que el código ya funciona sin tocarla, pero conviene dropearla para que el esquema quede limpio. Ya no es urgente (verificado que los inserts funcionan bien con la columna presente pero ignorada).
  - **F19 — Cargar leads por Excel en la página de Leads**: nuevo `components/cargar-leads-dialog.tsx`, botón "Cargar leads" en el header de `/leads`. A diferencia de "Nueva campaña", solo permite elegir una campaña **existente** (excluye `finalizada` del picker) y valida duplicados contra la BD además de contra el archivo (`lib/parse-leads-excel.ts` ahora acepta `existingPhones?: string[]`, motivo distinto: "Ya existe en esta campaña"). Solo inserta filas `estado === "ok"` (a diferencia de "Nueva campaña", que sí inserta duplicados-en-archivo — comportamiento existente sin tocar).
  - **F20 — Filtros de fecha en Leads**: un solo Select (`campoFecha`: fecha de creación del lead / fecha de subida de la campaña / fecha de la cita) + rango Desde/Hasta compartido, en vez de 3 rangos independientes (decisión del usuario). Las 3 fechas se leen de columnas ya existentes (`leads.creado_en`, `campanas.creado_en`, `citas.fecha_hora` vía join en `leads/page.tsx`), sin denormalizar. Columna "Cita" nueva en la tabla (ocupa el espacio que dejó "Modo"); fecha de campaña se muestra como subtexto bajo el nombre de la campaña.
  - Verificado en el navegador: build de producción limpio (sin warnings); filtro de fecha por "Fecha de la cita" con rango 26-28/jul da exactamente los 2 leads con cita agendada; "Cargar leads" detecta y excluye correctamente duplicados dentro del archivo y duplicados ya existentes en la campaña (probado subiendo el mismo archivo dos veces), inserta solo los válidos y el conteo se refleja sin recargar; "Nueva campaña" sigue creando campaña + leads correctamente sin `modo`; sin scroll horizontal en móvil (375px); datos de prueba borrados al terminar.
- **2026-07-25**: F14 completado — tabla de leads con filtros y búsqueda. `app/(dashboard)/leads/page.tsx` ahora hace fetch server-side de todos los leads + campañas (para el mapa id→nombre) y pasa todo a `components/leads-table.tsx` (client). Filtros combinables (AND): búsqueda por texto (nombre/empresa/teléfono, case-insensitive) + Select de estado (`ESTADO_ORDER`/`ESTADO_CONFIG` de `lib/estado-config.ts`, reusado del dashboard) + Select de campaña (mismo patrón `items={Record}` de `dashboard-metrics.tsx`). Columna nueva "Modo" con badge Bot/Manual (íconos `Bot`/`UserRound` de lucide). Estado vacío distinto para "sin leads todavía" (EmptyState de siempre) vs "0 resultados con estos filtros". Sin realtime en esta fase (no lo pide F14; queda para F15 si aplica ahí). Sin link a detalle de lead todavía (F15 no existe aún, evitar rutas muertas).
  - Verificado en el navegador: 15/15 leads cargan con datos reales del seed, búsqueda por texto funciona, filtro de estado solo funciona, combinación estado+campaña funciona (probado con "Cita agendada" + "Campana Referidos" → 1 resultado exacto), responsive en móvil (375px) sin scroll horizontal de página. `npm run build` limpio con el dev server detenido.
- **2026-07-25**: F13 completado — pausar/finalizar campaña. Nuevo: `components/campana-acciones.tsx`, usado junto a `LanzarCampanaButton` en la columna "Acciones" de `campanas/page.tsx` (borrador → Lanzar; activa → Pausar/Finalizar; pausada → Reanudar/Finalizar; finalizada → sin acciones, estado terminal). "Pausar"/"Reanudar" son directos (reversibles, sin diálogo); "Finalizar" pide confirmación en un `Dialog` porque no tiene vuelta atrás. Solo toca `campanas.estado` — no cambia leads (igual que "Lanzar", simulado). Verificado en el navegador: pausar, reanudar y finalizar funcionan y actualizan el badge/botones sin recargar; `npm run build` limpio con el dev server detenido. Dato de prueba revertido a `activa` después (estado original del seed) usando el propio cliente de Supabase del navegador (mismo mecanismo que ya usa la app, sin tocar credenciales manualmente).
- **2026-07-24**: Plan aprobado. Creados `supabase/schema.sql`, `supabase/seed.sql`, `docs/integracion-chatbot.md`.
- **2026-07-24**: Proyecto Supabase "DQC SAS" creado por el usuario. Ejecutados `schema.sql` y `seed.sql` (15 leads, 2 campañas, mensajes y citas de demo). "Confirm email" desactivado. Realtime confirmado en 3 tablas (`leads`, `mensajes`, `citas`). Project URL: `https://ojauhkmsrrrxzwdkmvou.supabase.co`.
- **2026-07-24**: Escaneo de seguridad (`/security-review`). Repo sin secretos expuestos. Security Advisor de Supabase bajó de 6 a 2 warnings tras aplicar B9 (los 2 restantes son de `rls_auto_enable()`, función interna de Supabase, no de nuestro esquema). `schema.sql` actualizado en el repo con el fix. Riesgo aceptado documentado: RLS da acceso total a cualquier usuario autenticado del equipo (decisión de diseño para demo de una sola organización).
- **2026-07-24**: F1 completado (scaffold + sistema de diseño) y F2/F4-F6 adelantados (auth + layout) para poder validar la dirección visual con algo navegable. Decisiones y hallazgos clave:
  - **Next.js 15.5.21, no 16**: Next 16 salió esta semana con breaking changes (Turbopack por defecto, `middleware.ts`→`proxy.ts`, APIs async obligatorias). Se fijó la versión 15 (madura, ampliamente probada) para un proyecto de negocio interno.
  - **shadcn/ui en este proyecto usa Base UI, no Radix** (`components.json` → `"style": "base-nova"`). El patrón `asChild` de Radix **no existe** aquí — se usa `render={<Componente />}` como children del trigger. Ya corregido en `mobile-nav.tsx` y `user-menu.tsx`. Tenerlo en cuenta al agregar más triggers compuestos (Select, Dialog, etc.) en fases futuras.
  - `DropdownMenuLabel` (Base UI `Menu.GroupLabel`) **requiere** estar envuelto en `DropdownMenuGroup`, si no, crashea en runtime. Se evitó usándolo suelto — se usó un `<div>` con las mismas clases en su lugar.
  - `lib/database.types.ts` debe tener la forma completa que exige `@supabase/postgrest-js` (`Relationships` por tabla + `Views`/`Functions`/`Enums`/`CompositeTypes` a nivel de schema), si no el build de producción falla con tipos `never`. Ya corregido — `npm run build` pasa limpio.
  - Paleta aplicada en `app/globals.css`: azul primario `#0c7cb5`, rojo de marca `#dc1f2e` (reservado para logo + estados críticos/destructivos, nunca como CTA primario), fondo blanco + `#f3f9fd` como wash ambiente. Tipografías: Plus Jakarta Sans (headings) + Inter (cuerpo/datos).
  - Logo: wordmark propio en SVG (`components/logo.tsx`) con el rojo de marca — **pendiente sustituir por el archivo oficial del logo** cuando el usuario lo comparta como PNG/SVG.
- **2026-07-25**: F9-F12 completados (listado de campañas, diálogo Nueva Campaña con Excel real, botón Lanzar campaña) — ver detalle en el turno anterior. Después, el usuario dio feedback negativo sobre el diseño/tipografía y "el dashboard se ve demasiado simple"; se aplicó `/design-taste-frontend` (nota: esa skill es para landing pages, no dashboards — se usó solo la parte de criterio de tipografía/color/materialidad que sí aplica). Cambios:
  - **Tipografía global cambiada de Plus Jakarta Sans + Inter a Geist + Geist Mono** (la familia de Vercel, pensada para interfaces/datos). Un solo `font-sans` para todo (headings vía peso, no familia distinta) + `font-mono` para cifras tabulares.
  - **Bug encontrado y corregido**: `html { @apply font-sans }` en `globals.css` no funcionaba porque la variable CSS de la fuente la inyecta `next/font` como clase en `<body>`, no en `<html>` — y las custom properties no suben en la cascada. Fix: `font-sans` va directo en el `<body>` (`app/layout.tsx`), no en `html`. Si se vuelve a tocar la fuente, recordar este detalle.
  - **Dashboard rediseñado**: se reemplazó el grid de 8 tarjetas idénticas (`MetricCard`, eliminado) por una sola tarjeta con jerarquía real — número total protagonista (`font-mono text-6xl`) + `EstadoBreakdown` (barra de proporción segmentada por color + leyenda con cifras tabulares). Nuevo: `components/estado-breakdown.tsx`, `ESTADO_SOLID_CLASSES` en `lib/estado-config.ts`.
  - Verificado en desktop (1280px) y móvil (375px): sin truncado de etiquetas, tipografía correcta en toda la app (login, sidebar, campañas, dashboard).
- **2026-07-25**: F12 verificado end-to-end en el navegador: "Lanzar" solo aparece en campañas `borrador`, el diálogo de confirmación cuenta bien los leads `sin_contactar` pendientes (probado con "Campaña Referidos": 2 de 6 leads, el resto ya tenía otros estados del seed), y al confirmar la campaña queda `activa` + esos leads pasan a `contactado` — reflejado correctamente en el dashboard (Sin contactar 4→2, Contactado 2→4). Nota de depuración: al probar diálogos con JS inyectado, cuidado con dejar un `Dialog` abierto de una prueba anterior — su overlay (casi invisible, `bg-black/10`) intercepta clics de pruebas siguientes y parece un bug que no existe. Verificar `document.querySelectorAll('[role="dialog"]').length` antes de sospechar del componente.
  - `git init` corrido en la raíz del proyecto. **Aún sin commit** — pendiente de que el usuario lo pida explícitamente.
  - Verificación: login, registro, logout, guard de middleware, nav activa, colapso responsive (móvil) y `npm run build` — todo probado y sin errores.
- **2026-07-24**: F7/F8 completados — dashboard de métricas conectado a Supabase con realtime. Nuevo: `lib/estado-config.ts` (mapeo compartido label/ícono/color por `estado`, reusar en F14/F15), `components/metric-card.tsx`, `components/dashboard-metrics.tsx`. Verificado con datos reales (conteos exactos contra `seed.sql`) y con un `UPDATE` de prueba en Supabase que se reflejó en el dashboard sin recargar la página (revertido después para no ensuciar el seed).
  - **Nuevo hallazgo Base UI**: `<Select>` con `value`/`onValueChange` no muestra la etiqueta del item seleccionado a menos que se pase `items={Record<string, ReactNode>}` al `<Select>` raíz — si no, `SelectValue` muestra el `value` crudo (ej. el UUID). Ya corregido en `dashboard-metrics.tsx`; tenerlo en cuenta para selects futuros (filtro de leads en F14).
  - **No correr `npm run build` mientras `npm run dev` está activo**: Next.js 15 no separa las carpetas de salida de dev/build (eso es solo en Next 16), así que ambos procesos escriben a `.next/` y lo corrompen (`Internal Server Error` + `ENOENT ...buildManifest.js.tmp...`). Si pasa, parar el dev server, borrar `.next/`, y reiniciar.
- **2026-07-24**: F9 completado — listado de campañas. Tabla con nombre, estado (badge por color), conteo de leads, archivo de origen, creador (fallback "Equipo comercial" cuando `creado_por` es null, como en el seed), fecha en español. Nuevo: `components/estado-badge.tsx` (reusable) y `CAMPANA_ESTADO_CONFIG` en `lib/estado-config.ts`. Verificado con datos reales (9 y 6 leads exactos por campaña) y sin scroll horizontal de página en móvil (la tabla scrollea en su propio contenedor). Build limpio con el dev server detenido (evitando el problema de corrupción de `.next/`).
- **2026-07-24**: F10/F11 completados — diálogo "Nueva campaña" completo (no solo el preview): formulario (nombre + mensaje), carga de Excel, parseo y validación client-side, y el insert real de `campanas` + `leads`. Nuevo: `lib/parse-leads-excel.ts` (parseo con `xlsx`, matching de encabezados case/acento-insensible, detección de filas sin nombre/teléfono y de teléfonos duplicados dentro del archivo) y `components/nueva-campana-dialog.tsx`.
  - **Probado de extremo a extremo con un Excel real**: generado con Node (`xlsx`) con 2 filas válidas, 1 duplicada y 1 sin teléfono → el preview mostró exactamente "3 listos / 1 con teléfono repetido / 1 se van a omitir", y al confirmar se creó la campaña + 3 leads, reflejados correctamente en la tabla de campañas y en el dashboard (18 leads, +3 sin_contactar). Datos de prueba limpiados después (`DELETE` en Supabase + archivo temporal borrado).
  - **Truco para probar `<input type="file">` en este entorno de automatización**: no se puede setear `.value` de un input file por seguridad del navegador, y pegar un base64 grande a mano por `type` es propenso a errores. Lo que funcionó: copiar el archivo de prueba a `public/` del proyecto, y en el navegador hacer `fetch('/archivo.xlsx')` → `Blob` → `new File([...])` → `DataTransfer` → asignar a `input.files` → `dispatchEvent(new Event('change', {bubbles:true}))`. Recordar borrar el archivo de `public/` después (no debe quedar en el repo).
  - Nota: agregar/quitar archivos en `public/` mientras el dev server está corriendo puede disparar un reload que resetea el estado de la página (cerró el diálogo a mitad de prueba) — no es un bug de la app, solo hay que volver a abrir el diálogo después.
