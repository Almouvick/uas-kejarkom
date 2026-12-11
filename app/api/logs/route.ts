/**
 * GET /api/logs
 * Mengembalikan data login_logs dan blocked_ips terbaru.
 * Hanya bisa diakses oleh pengguna yang sudah login (sesi valid).
 */
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";

export async function GET(request: NextRequest) {
  // Pastikan hanya user yang sudah login yang bisa akses
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  if (!claimsData?.claims) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = createServiceClient();

  const url = new URL(request.url);
  const limitParam = url.searchParams.get("limit");
  const limit = Math.min(parseInt(limitParam ?? "50", 10), 200);

  // Ambil log terbaru
  const { data: logs, error: logsError } = await db
    .from("login_logs")
    .select("id, ip_address, email, status, user_agent, created_at")
    .order("created_at", { ascending: false })
    .limit(limit);

  // Ambil IP yang sedang diblokir (belum kadaluarsa)
  const now = new Date().toISOString();
  const { data: blocked, error: blockedError } = await db
    .from("blocked_ips")
    .select("ip_address, reason, blocked_at, unblock_at")
    .gt("unblock_at", now)
    .order("blocked_at", { ascending: false });

  // Hitung statistik sederhana
  const totalLogs = logs?.length ?? 0;
  const failedCount = logs?.filter((l) => l.status === "failed").length ?? 0;
  const blockedCount = logs?.filter((l) => l.status === "blocked").length ?? 0;
  const successCount = logs?.filter((l) => l.status === "success").length ?? 0;

  if (logsError || blockedError) {
    console.error("[/api/logs]", logsError ?? blockedError);
    return NextResponse.json(
      { error: "Gagal mengambil data log." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    logs: logs ?? [],
    blockedIps: blocked ?? [],
    stats: {
      total: totalLogs,
      success: successCount,
      failed: failedCount,
      blocked: blockedCount,
    },
  });
}
