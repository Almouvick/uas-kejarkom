/**
 * Modul pengiriman notifikasi ke Telegram Bot.
 *
 * Setup:
 *   1. Buat bot lewat @BotFather → dapat BOT_TOKEN
 *   2. Chat bot kamu sekali, lalu buka:
 *      https://api.telegram.org/bot<TOKEN>/getUpdates
 *      Ambil nilai chat.id dari JSON → itu CHAT_ID kamu
 *   3. Isi .env.local:
 *      TELEGRAM_BOT_TOKEN=...
 *      TELEGRAM_CHAT_ID=...
 */

const TELEGRAM_API = "https://api.telegram.org";

function escapeMarkdown(text: string): string {
  // Escape karakter spesial MarkdownV2
  return text.replace(/([_*[\]()~`>#+\-=|{}.!\\])/g, "\\$1");
}

/**
 * Kirim pesan teks ke Telegram.
 * Gunakan MarkdownV2 agar pesan bisa dibold/italic.
 */
export async function sendTelegramAlert(message: string): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!token || !chatId) {
    console.warn(
      "[Telegram] TELEGRAM_BOT_TOKEN atau TELEGRAM_CHAT_ID belum diisi. Alert tidak dikirim."
    );
    return;
  }

  const url = `${TELEGRAM_API}/bot${token}/sendMessage`;

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text: message,
        parse_mode: "HTML",
      }),
    });

    if (!res.ok) {
      const err = await res.text();
      console.error("[Telegram] Gagal kirim pesan:", err);
    } else {
      console.log("[Telegram] Alert berhasil dikirim.");
    }
  } catch (err) {
    console.error("[Telegram] Error saat fetch:", err);
  }
}

/**
 * Template alert brute force.
 */
export function buildBruteForceAlert(params: {
  ip: string;
  email: string;
  attemptCount: number;
  windowSeconds: number;
  blockedUntil: Date;
}): string {
  const { ip, email, attemptCount, windowSeconds, blockedUntil } = params;

  const waktu = new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "medium",
    timeZone: "Asia/Jakarta",
  }).format(new Date());

  const blokirSampai = new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "medium",
    timeZone: "Asia/Jakarta",
  }).format(blockedUntil);

  return (
    `⚠️ <b>BRUTE FORCE TERDETEKSI</b>\n\n` +
    `🌐 <b>IP Address :</b> <code>${ip}</code>\n` +
    `📧 <b>Email      :</b> <code>${email}</code>\n` +
    `🔢 <b>Percobaan  :</b> ${attemptCount}x dalam ${windowSeconds} detik\n` +
    `🕐 <b>Waktu      :</b> ${waktu}\n` +
    `🔒 <b>IP Diblokir:</b> sampai ${blokirSampai}\n\n` +
    `<i>Sumber: UAS Kejarkom — Brute Force Detector</i>`
  );
}
