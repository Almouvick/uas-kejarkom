import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  isIpBlocked,
  logLoginAttempt,
  checkAndMitigate,
  FAIL_THRESHOLD,
  WARN_THRESHOLD,
  BLOCK_DURATION_SECONDS,
} from "@/lib/brute-force";

/** Ambil IP asli dari header request (mendukung reverse proxy Vercel). */
function getClientIp(request: NextRequest): string {
  // Vercel menyediakan x-forwarded-for, ambil IP pertama (IP asli client)
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const ip = forwarded.split(",")[0].trim();
    if (ip) return ip;
  }
  return (
    request.headers.get("x-real-ip") ??
    request.headers.get("cf-connecting-ip") ?? // Cloudflare
    "unknown"
  );
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const userAgent = request.headers.get("user-agent") ?? undefined;

  // ── 1. Cek apakah IP sedang diblokir ───────────────────────
  const blockStatus = await isIpBlocked(ip);
  if (blockStatus.isBlocked) {
    // Catat ke log sebagai percobaan yang diblokir
    const bodyClone = request.clone();
    let email = "unknown";
    try {
      const b = await bodyClone.json();
      email = String(b.email ?? "").trim();
    } catch {
      /* abaikan error parsing */
    }

    await logLoginAttempt({ ip_address: ip, email, status: "blocked", user_agent: userAgent });

    return NextResponse.json(
      {
        error: `Terlalu banyak percobaan gagal. IP kamu diblokir sementara. Coba lagi dalam ${blockStatus.remainingSeconds} detik.`,
      },
      { status: 429 }
    );
  }

  // ── 2. Parse body request ───────────────────────────────────
  let email = "";
  let password = "";

  try {
    const contentType = request.headers.get("content-type") ?? "";
    if (contentType.includes("application/json")) {
      const body = await request.json();
      email = String(body.email ?? "").trim();
      password = String(body.password ?? "");
    } else {
      const formData = await request.formData();
      email = String(formData.get("email") ?? "").trim();
      password = String(formData.get("password") ?? "");
    }
  } catch {
    return NextResponse.json(
      { error: "Format request tidak valid." },
      { status: 400 }
    );
  }

  if (!email || !password) {
    return NextResponse.json(
      { error: "Email dan password wajib diisi." },
      { status: 400 }
    );
  }

  // ── 3. Coba login ke Supabase Auth ──────────────────────────
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    // Login gagal → catat log lalu cek threshold
    await logLoginAttempt({
      ip_address: ip,
      email,
      status: "failed",
      user_agent: userAgent,
    });

    const { failCount, blocked } = await checkAndMitigate(ip, email);

    // Hitung sisa percobaan sebelum diblokir
    const remaining = Math.max(0, FAIL_THRESHOLD - failCount);

    if (blocked) {
      return NextResponse.json(
        {
          error: "Email atau password salah.",
          warning: `IP kamu telah diblokir selama ${BLOCK_DURATION_SECONDS} detik karena terlalu banyak percobaan gagal.`,
          blocked: true,
        },
        { status: 401 }
      );
    }

    if (remaining <= WARN_THRESHOLD) {
      return NextResponse.json(
        {
          error: "Email atau password salah.",
          warning: `Peringatan: ${remaining} percobaan lagi, IP kamu akan diblokir sementara selama ${BLOCK_DURATION_SECONDS} detik.`,
          remainingAttempts: remaining,
        },
        { status: 401 }
      );
    }

    return NextResponse.json(
      { error: "Email atau password salah." },
      { status: 401 }
    );
  }

  // ── 4. Login berhasil ───────────────────────────────────────
  await logLoginAttempt({
    ip_address: ip,
    email,
    status: "success",
    user_agent: userAgent,
  });

  return NextResponse.json(
    {
      message: "Login berhasil.",
      user: {
        id: data.user.id,
        email: data.user.email,
      },
    },
    { status: 200 }
  );
}
