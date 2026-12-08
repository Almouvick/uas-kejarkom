import { redirect } from "next/navigation";
import {
  Activity,
  Bell,
  CheckCircle2,
  Clock,
  KeyRound,
  LayoutDashboard,
  Lock,
  LogOut,
  Server,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

function formatDate(iso?: string | null) {
  if (!iso) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));
}

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();

  if (!claimsData?.claims) {
    redirect("/login");
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const displayName =
    (user.user_metadata?.full_name as string | undefined) ||
    user.email?.split("@")[0] ||
    "Pengguna";

  const statusCards = [
    {
      label: "Autentikasi",
      value: "Supabase Auth",
      badge: "Aktif",
      badgeColor: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
      icon: UserCheck,
      description: "Sesi login diverifikasi melalui cookie SSR.",
    },
    {
      label: "Rate Limiting",
      value: "Siap Dipasang",
      badge: "Tahap Berikutnya",
      badgeColor: "border-amber-500/30 bg-amber-500/10 text-amber-300",
      icon: ShieldAlert,
      description: "Pembatasan percobaan login per alamat IP.",
    },
    {
      label: "Account Lockout",
      value: "Siap Dipasang",
      badge: "Tahap Berikutnya",
      badgeColor: "border-amber-500/30 bg-amber-500/10 text-amber-300",
      icon: Lock,
      description: "Kunci akun sementara setelah gagal beruntun.",
    },
    {
      label: "Alert Telegram",
      value: "Belum Terhubung",
      badge: "Tahap Berikutnya",
      badgeColor: "border-zinc-700 bg-zinc-800/80 text-zinc-300",
      icon: Bell,
      description: "Notifikasi real-time ke bot Telegram saat serangan.",
    },
  ];

  const roadmapItems = [
    {
      title: "Halaman Login & Registrasi Supabase Auth",
      status: "Selesai",
      done: true,
    },
    {
      title: "Dashboard & Proteksi Route dengan Next.js Proxy",
      status: "Selesai",
      done: true,
    },
    {
      title: "Pencatatan Log Percobaan Login (IP, Email, Waktu, Status)",
      status: "Selanjutnya",
      done: false,
    },
    {
      title: "Deteksi Brute Force + Rate Limiting + Account Lockout",
      status: "Selanjutnya",
      done: false,
    },
    {
      title: "Notifikasi Real-Time ke Bot Telegram",
      status: "Selanjutnya",
      done: false,
    },
  ];

  return (
    <div className="flex min-h-screen flex-1 bg-zinc-950 text-zinc-100">
      {/* Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-zinc-800/80 bg-zinc-900/40 p-5 lg:flex">
        <div className="mb-8 flex items-center gap-3 px-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-white">UAS Kejarkom</p>
            <p className="text-xs text-zinc-500">Auth & Security Lab</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1">
          <div className="flex items-center gap-3 rounded-xl bg-zinc-800/80 px-3 py-2.5 text-sm font-medium text-white">
            <LayoutDashboard className="h-4 w-4 text-emerald-400" />
            Overview
          </div>
          <div className="flex items-center justify-between rounded-xl px-3 py-2.5 text-sm text-zinc-500">
            <span className="flex items-center gap-3">
              <Activity className="h-4 w-4" />
              Log Login
            </span>
            <span className="rounded-md border border-zinc-800 bg-zinc-900 px-1.5 py-0.5 text-[10px]">
              Soon
            </span>
          </div>
          <div className="flex items-center justify-between rounded-xl px-3 py-2.5 text-sm text-zinc-500">
            <span className="flex items-center gap-3">
              <ShieldAlert className="h-4 w-4" />
              Brute Force
            </span>
            <span className="rounded-md border border-zinc-800 bg-zinc-900 px-1.5 py-0.5 text-[10px]">
              Soon
            </span>
          </div>
          <div className="flex items-center justify-between rounded-xl px-3 py-2.5 text-sm text-zinc-500">
            <span className="flex items-center gap-3">
              <Bell className="h-4 w-4" />
              Alert Telegram
            </span>
            <span className="rounded-md border border-zinc-800 bg-zinc-900 px-1.5 py-0.5 text-[10px]">
              Soon
            </span>
          </div>
        </nav>

        <div className="mt-auto rounded-xl border border-zinc-800/80 bg-zinc-950/60 p-3.5">
          <p className="truncate text-xs font-medium text-zinc-200">
            {displayName}
          </p>
          <p className="truncate text-[11px] text-zinc-500">{user.email}</p>
          <form action="/api/auth/logout" method="post" className="mt-3">
            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-300"
            >
              <LogOut className="h-3.5 w-3.5" />
              Keluar
            </button>
          </form>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col">
        {/* Topbar */}
        <header className="flex items-center justify-between border-b border-zinc-800/80 bg-zinc-900/30 px-6 py-4 backdrop-blur">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 lg:hidden">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-white">Dashboard</h1>
              <p className="text-xs text-zinc-400">
                Wadah Web Login — Proyek UAS Keamanan Jaringan & Komputer
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300 sm:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Sesi Aktif
            </span>
            <form action="/api/auth/logout" method="post" className="lg:hidden">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-red-500/40 hover:text-red-300"
              >
                <LogOut className="h-3.5 w-3.5" />
                Keluar
              </button>
            </form>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 p-6">
          {/* Welcome Banner */}
          <section className="rounded-2xl border border-zinc-800/80 bg-gradient-to-br from-zinc-900 via-zinc-900 to-emerald-950/30 p-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-emerald-400">
                  Login Berhasil
                </p>
                <h2 className="mt-1 text-2xl font-semibold text-white">
                  Selamat datang, {displayName}
                </h2>
                <p className="mt-1 text-sm text-zinc-400">
                  Kamu berhasil masuk menggunakan autentikasi Supabase. Halaman
                  ini terlindungi dan hanya bisa diakses oleh pengguna yang
                  sudah login.
                </p>
              </div>
              <div className="shrink-0 rounded-xl border border-zinc-800 bg-zinc-950/70 px-4 py-3 font-mono text-xs text-zinc-400">
                <div className="flex items-center gap-2 text-zinc-300">
                  <Server className="h-3.5 w-3.5 text-emerald-400" />
                  <span>uas-kejarkom</span>
                </div>
                <div className="mt-1 text-[11px] text-zinc-500">
                  Endpoint: POST /api/auth/login
                </div>
              </div>
            </div>
          </section>

          {/* Stat Cards */}
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {statusCards.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.label}
                  className="rounded-2xl border border-zinc-800/80 bg-zinc-900/60 p-5"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950 text-zinc-300">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${card.badgeColor}`}
                    >
                      {card.badge}
                    </span>
                  </div>
                  <p className="mt-4 text-xs text-zinc-400">{card.label}</p>
                  <p className="mt-0.5 text-lg font-semibold text-white">
                    {card.value}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-zinc-500">
                    {card.description}
                  </p>
                </div>
              );
            })}
          </section>

          {/* Bottom 2 columns */}
          <section className="grid gap-6 lg:grid-cols-2">
            {/* Session Info */}
            <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/60 p-6">
              <div className="mb-4 flex items-center gap-2.5">
                <KeyRound className="h-4 w-4 text-emerald-400" />
                <h3 className="text-sm font-semibold text-white">
                  Informasi Sesi Akun
                </h3>
              </div>

              <dl className="divide-y divide-zinc-800/80 text-sm">
                <div className="flex items-center justify-between py-3">
                  <dt className="text-zinc-400">Email</dt>
                  <dd className="font-medium text-zinc-100">{user.email}</dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-3">
                  <dt className="text-zinc-400">User ID</dt>
                  <dd className="truncate font-mono text-xs text-zinc-300">
                    {user.id}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-3">
                  <dt className="text-zinc-400">Login Terakhir</dt>
                  <dd className="text-zinc-200">
                    {formatDate(user.last_sign_in_at)}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-3">
                  <dt className="text-zinc-400">Akun Dibuat</dt>
                  <dd className="text-zinc-200">
                    {formatDate(user.created_at)}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Roadmap */}
            <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/60 p-6">
              <div className="mb-4 flex items-center gap-2.5">
                <Clock className="h-4 w-4 text-emerald-400" />
                <h3 className="text-sm font-semibold text-white">
                  Progress Modul Proyek UAS
                </h3>
              </div>

              <ul className="space-y-3">
                {roadmapItems.map((item) => (
                  <li
                    key={item.title}
                    className="flex items-center justify-between gap-3 rounded-xl border border-zinc-800/70 bg-zinc-950/50 px-3.5 py-2.5 text-sm"
                  >
                    <span className="flex items-center gap-2.5">
                      <CheckCircle2
                        className={`h-4 w-4 shrink-0 ${
                          item.done ? "text-emerald-400" : "text-zinc-600"
                        }`}
                      />
                      <span
                        className={item.done ? "text-zinc-100" : "text-zinc-400"}
                      >
                        {item.title}
                      </span>
                    </span>
                    <span
                      className={`shrink-0 rounded-md px-2 py-0.5 text-[11px] font-medium ${
                        item.done
                          ? "bg-emerald-500/10 text-emerald-300"
                          : "bg-zinc-800 text-zinc-400"
                      }`}
                    >
                      {item.status}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
