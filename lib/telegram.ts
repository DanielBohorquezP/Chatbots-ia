const TELEGRAM_BOT_USERNAME = process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME;

/**
 * Link que vincula un lead con su chat de Telegram: al abrirlo y presionar
 * "Iniciar", el bot recibe el lead_id como startPayload (ver manejarStart en
 * el repo del chatbot) y envía el primer mensaje de la campaña.
 */
export function buildTelegramDeepLink(leadId: string): string | null {
  if (!TELEGRAM_BOT_USERNAME) return null;
  return `https://t.me/${TELEGRAM_BOT_USERNAME}?start=${leadId}`;
}
