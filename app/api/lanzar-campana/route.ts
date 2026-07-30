import { NextResponse } from "next/server";

/**
 * Puente server-side hacia el bot de Telegram: el botón "Lanzar campaña" le
 * pega a esta ruta (no directo al bot) para que BOT_API_SECRET nunca llegue
 * al navegador. El bot manda la plantilla real a los leads que ya tienen
 * telegram_chat_id (ya iniciaron conversación antes); los que no, siguen el
 * flujo normal de deep link que ya maneja el cliente.
 */
export async function POST(request: Request) {
  let campanaId: string | undefined;
  try {
    const body = await request.json();
    campanaId = body?.campanaId;
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  if (!campanaId) {
    return NextResponse.json({ error: "falta campanaId" }, { status: 400 });
  }

  const botApiUrl = process.env.BOT_API_URL;
  if (!botApiUrl) {
    // No es un error del usuario: el dashboard sigue funcionando con el
    // flujo de deep link, solo no hay envío automático configurado todavía.
    return NextResponse.json({ enviados: 0, enviadosLeadIds: [], sinAutoEnvio: true });
  }

  try {
    const res = await fetch(`${botApiUrl}/enviar-campana`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(process.env.BOT_API_SECRET ? { Authorization: `Bearer ${process.env.BOT_API_SECRET}` } : {}),
      },
      body: JSON.stringify({ campanaId }),
      signal: AbortSignal.timeout(20000),
    });
    const data = await res.json();
    if (!res.ok) {
      return NextResponse.json({ error: data?.error || "error del bot" }, { status: res.status });
    }
    return NextResponse.json(data);
  } catch (err) {
    console.error("Error llamando al bot:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "error contactando al bot" },
      { status: 502 }
    );
  }
}
