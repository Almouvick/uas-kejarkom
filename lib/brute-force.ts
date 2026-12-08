/**
 * Modul deteksi dan mitigasi brute force.
 *
 * Alur kerja:
 *   1. Setiap percobaan login dicatat ke tabel login_logs
 *   2. Setelah mencatat gagal, hitung berapa kali IP yang sama
 *      gagal dalam WINDOW_SECONDS terakhir
 *   3. Kalau >= FAIL_THRESHOLD → blokir IP di tabel blocked_ips
 *      dan kirim alert Telegram
 *   4. Di awal setiap request login, cek dulu apakah IP sudah
 *      ada di tabel blocked_ips dan belum kadaluarsa
 */

import { createServiceClient } from "@/lib/supabase/service";
import { sendTelegramAlert, buildBruteForceAlert } from "@/lib/telegram";

// ── Konfigurasi deteksi ──────────────────────────────────────
/** Berapa kali gagal dalam satu jendela waktu sebelum dianggap serangan */
export const FAIL_THRESHOLD = 5;

/** Mulai tampilkan peringatan sisa percobaan saat tinggal sekian */
export const WARN_THRESHOLD = 2;

/** Jendela waktu (detik) untuk menghitung percobaan gagal */
export const WINDOW_SECONDS = 60;

/** Lama blokir IP (detik) setelah terdeteksi sebagai serangan */
export const BLOCK_DURATION_SECONDS = 300; // 5 menit
// ────────────────────────────────────────────────────────────

export type LoginStatus = "success" | "failed" | "blocked";

export interface LogEntry {
  ip_address: string;
  email: string;
  status: LoginStatus;
  user_agent?: string;
}

export interface BlockedCheckResult {
  isBlocked: boolean;
  /** Waktu blokir berakhir (ada jika isBlocked = true) */
  unblockAt?: Date;
  /** Sisa detik blokir */
  remainingSeconds?: number;
}

/**
 * Catat percobaan login ke database.
 */
export async function logLoginAttempt(entry: LogEntry): Promise<void> {
  const db = createServiceClient();

  const { error } = await db.from("login_logs").insert({
    ip_address: entry.ip_address,
    email: entry.email,
    status: entry.status,
    user_agent: entry.user_agent ?? null,
  });

  if (error) {
    console.error("[BruteForce] Gagal catat log:", error.message);
  }
}

/**
 * Periksa apakah IP sedang diblokir.
 * Blokir yang sudah kadaluarsa dianggap tidak berlaku.
 */
export async function isIpBlocked(ip: string): Promise<BlockedCheckResult> {
  const db = createServiceClient();
  const now = new Date().toISOString();

  const { data, error } = await db
    .from("blocked_ips")
    .select("unblock_at")
    .eq("ip_address", ip)
    .gt("unblock_at", now) // hanya yang belum kadaluarsa
    .maybeSingle();

  if (error) {
    console.error("[BruteForce] Gagal cek blokir:", error.message);
    return { isBlocked: false };
  }

  if (!data) {
    return { isBlocked: false };
  }

  const unblockAt = new Date(data.unblock_at);
  const remainingSeconds = Math.ceil(
    (unblockAt.getTime() - Date.now()) / 1000
  );

  return { isBlocked: true, unblockAt, remainingSeconds };
}

/**
 * Periksa apakah percobaan gagal dari IP ini sudah melewati threshold.
 * Kalau iya: blokir IP dan kirim alert Telegram.
 *
 * Dipanggil hanya setelah login gagal.
 * Mengembalikan jumlah percobaan gagal dan apakah IP baru saja diblokir.
 */
export async function checkAndMitigate(
  ip: string,
  email: string
): Promise<{ failCount: number; blocked: boolean }> {
  const db = createServiceClient();

  // Hitung percobaan gagal dalam window terakhir
  const windowStart = new Date(
    Date.now() - WINDOW_SECONDS * 1000
  ).toISOString();

  const { count, error: countError } = await db
    .from("login_logs")
    .select("*", { count: "exact", head: true })
    .eq("ip_address", ip)
    .eq("status", "failed")
    .gte("created_at", windowStart);

  if (countError) {
    console.error("[BruteForce] Gagal hitung percobaan:", countError.message);
    return { failCount: 0, blocked: false };
  }

  const failCount = count ?? 0;
  console.log(
    `[BruteForce] IP ${ip} → ${failCount} gagal dalam ${WINDOW_SECONDS}s (threshold: ${FAIL_THRESHOLD})`
  );

  if (failCount < FAIL_THRESHOLD) {
    return { failCount, blocked: false };
  }

  // Sudah melewati threshold → blokir IP
  const unblockAt = new Date(Date.now() + BLOCK_DURATION_SECONDS * 1000);

  // Upsert: kalau IP sudah ada di tabel, perbarui waktu blokirnya
  const { error: blockError } = await db.from("blocked_ips").upsert(
    {
      ip_address: ip,
      reason: `${failCount} gagal login dalam ${WINDOW_SECONDS} detik`,
      blocked_at: new Date().toISOString(),
      unblock_at: unblockAt.toISOString(),
      notified: true,
    },
    { onConflict: "ip_address" }
  );

  if (blockError) {
    console.error("[BruteForce] Gagal blokir IP:", blockError.message);
    return { failCount, blocked: false };
  }

  console.log(
    `[BruteForce] IP ${ip} diblokir sampai ${unblockAt.toISOString()}`
  );

  // Kirim alert Telegram
  const message = buildBruteForceAlert({
    ip,
    email,
    attemptCount: failCount,
    windowSeconds: WINDOW_SECONDS,
    blockedUntil: unblockAt,
  });

  await sendTelegramAlert(message);

  return { failCount, blocked: true };
}
