import { createServiceClient } from "@/lib/supabase/service";
import { sendTelegramAlert, buildBruteForceAlert } from "@/lib/telegram";

export const FAIL_THRESHOLD = 5;
export const WINDOW_SECONDS = 60;
export const BLOCK_DURATION_SECONDS = 300;

export type LoginStatus = "success" | "failed" | "blocked";

export interface LogEntry {
  ip_address: string;
  email: string;
  status: LoginStatus;
  user_agent?: string;
}

export interface BlockedCheckResult {
  isBlocked: boolean;
  unblockAt?: Date;
  remainingSeconds?: number;
}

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

export async function isIpBlocked(ip: string): Promise<BlockedCheckResult> {
  const db = createServiceClient();
  const now = new Date().toISOString();

  const { data, error } = await db
    .from("blocked_ips")
    .select("unblock_at")
    .eq("ip_address", ip)
    .gt("unblock_at", now)
    .maybeSingle();

  if (error) {
    console.error("[BruteForce] Gagal cek blokir:", error.message);
    return { isBlocked: false };
  }

  if (!data) return { isBlocked: false };

  const unblockAt = new Date(data.unblock_at);
  const remainingSeconds = Math.ceil((unblockAt.getTime() - Date.now()) / 1000);
  return { isBlocked: true, unblockAt, remainingSeconds };
}

export async function checkAndMitigate(ip: string, email: string): Promise<void> {
  const db = createServiceClient();

  const windowStart = new Date(Date.now() - WINDOW_SECONDS * 1000).toISOString();

  const { count, error: countError } = await db
    .from("login_logs")
    .select("*", { count: "exact", head: true })
    .eq("ip_address", ip)
    .eq("status", "failed")
    .gte("created_at", windowStart);

  if (countError) {
    console.error("[BruteForce] Gagal hitung percobaan:", countError.message);
    return;
  }

  const failCount = count ?? 0;
  console.log(
    `[BruteForce] IP ${ip} → ${failCount} gagal dalam ${WINDOW_SECONDS}s (threshold: ${FAIL_THRESHOLD})`
  );

  if (failCount < FAIL_THRESHOLD) return;

  const unblockAt = new Date(Date.now() + BLOCK_DURATION_SECONDS * 1000);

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
    return;
  }

  console.log(`[BruteForce] IP ${ip} diblokir sampai ${unblockAt.toISOString()}`);

  const message = buildBruteForceAlert({
    ip,
    email,
    attemptCount: failCount,
    windowSeconds: WINDOW_SECONDS,
    blockedUntil: unblockAt,
  });

  await sendTelegramAlert(message);
}
