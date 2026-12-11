"use client";

import { useEffect, useState, useCallback } from "react";
import Image from "next/image";
import MatrixRain from "@/app/components/matrix-rain";
import {
  Activity,
  Ban,
  Bell,
  CheckCircle2,
  KeyRound,
  LayoutDashboard,
  Lock,
  LogOut,
  RefreshCw,
  Server,
  ShieldAlert,
  TrendingUp,
  UserCheck,
  XCircle,
} from "lucide-react";

interface LogEntry {
  id: number;
  ip_address: string;
  email: string;
  status: string;
  user_agent: string | null;
  created_at: string;
}

interface BlockedIp {
  ip_address: string;
  reason: string;
  blocked_at: string;
  unblock_at: string;
}

interface Stats {
  total: number;
  success: number;
  failed: number;
  blocked: number;
}

interface TopIp {
  ip: string;
  count: number;
}

interface DashboardClientProps {
  displayName: string;
  email: string;
  lastSignIn: string | null;
  createdAt: string | null;
}

function formatDate(iso?: string | null) {
  if (!iso) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(new Date(iso));
}

function StatusBadge({ status }: { status: string }) {
  if (status === "success")
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
        <CheckCircle2 className="h-3 w-3" /> Berhasil
      </span>
    );
  if (status === "failed")
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-red-500/30 bg-red-500/10 px-2 py-0.5 text-[11px] font-medium text-red-300">
        <XCircle className="h-3 w-3" /> Gagal
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-orange-500/30 bg-orange-500/10 px-2 py-0.5 text-[11px] font-medium text-orange-300">
      <Ban className="h-3 w-3" /> Diblokir
    </span>
  );
}

export default function DashboardClient({
  displayName,
  email,
  lastSignIn,
  createdAt,
}: DashboardClientProps) {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [blockedIps, setBlockedIps] = useState<BlockedIp[]>([]);
  const [stats, setStats] = useState<Stats>({ total: 0, success: 0, failed: 0, blocked: 0 });
  const [topIps, setTopIps] = useState<TopIp[]>([]);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = useCallback(async (showSpinner = false) => {
    if (showSpinner) setRefreshing(true);
    try {
      const res = await fetch("/api/logs?limit=100");
      if (!res.ok) return;
      const data = await res.json();

      setLogs(data.logs ?? []);
      setBlockedIps(data.blockedIps ?? []);
      setStats(data.stats ?? { total: 0, success: 0, failed: 0, blocked: 0 });

      // Hitung top IP yang paling sering gagal
      const failedLogs: LogEntry[] = (data.logs ?? []).filter(
        (l: LogEntry) => l.status === "failed"
      );
      const ipCount: Record<string, number> = {};
      failedLogs.forEach((l) => {
        ipCount[l.ip_address] = (ipCount[l.ip_address] ?? 0) + 1;
      });
      const sorted = Object.entries(ipCount)
        .map(([ip, count]) => ({ ip, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);
      setTopIps(sorted);
      setLastRefresh(new Date());
    } catch {
      // abaikan error jaringan
    } finally {
      setRefreshing(false);
    }
  }, []);

  // Fetch awal
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Auto-refresh setiap 10 detik
  useEffect(() => {
    const interval = setInterval(() => fetchData(), 10000);
    return () => clearInterval(interval);
  }, [fetchData]);

  return (
    <div className="flex min-h-screen flex-1 bg-zinc-950 text-zinc-100">
      {/* Matrix Rain Background */}
      <MatrixRain />

      {/* Sidebar */}
      <aside className="relative z-10 hidden w-64 shrink-0 flex-col border-r border-zinc-800/40 bg-transparent p-5 lg:flex backdrop-blur-sm">
        <div className="mb-8 flex items-center gap-3 px-2">
          <div className="flex h-9 w-9 items-center justify-center overflow-hidden">
            <Image src="/logo2.png" alt="Logo" width={36} height={36} className="object-contain" />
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
          <div className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-zinc-400">
            <Activity className="h-4 w-4" />
            Log Login
            <span className="ml-auto rounded-md border border-zinc-700 bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-400">
              {stats.total}
            </span>
          </div>
          <div className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-zinc-400">
            <ShieldAlert className="h-4 w-4" />
            IP Diblokir
            <span className="ml-auto rounded-md border border-orange-700/40 bg-orange-900/30 px-1.5 py-0.5 text-[10px] text-orange-300">
              {blockedIps.length}
            </span>
          </div>
          <div className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-zinc-400">
            <Bell className="h-4 w-4" />
            Alert Telegram
            <span className="ml-auto rounded-md border border-emerald-700/40 bg-emerald-900/30 px-1.5 py-0.5 text-[10px] text-emerald-300">
              Aktif
            </span>
          </div>
        </nav>

        <div className="mt-auto rounded-xl border border-zinc-800/80 bg-zinc-950/60 p-3.5">
          <p className="truncate text-xs font-medium text-zinc-200">{displayName}</p>
          <p className="truncate text-[11px] text-zinc-500">{email}</p>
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

      {/* Main */}
      <div className="relative z-10 flex flex-1 flex-col">
        {/* Topbar */}
        <header className="flex items-center justify-between border-b border-zinc-800/40 bg-transparent px-6 py-4 backdrop-blur-sm">
          <div>
            <h1 className="text-lg font-semibold text-white">Dashboard</h1>
            <p className="text-xs text-zinc-400">
              Brute Force Detector — Proyek UAS Keamanan Jaringan & Komputer
            </p>
          </div>
          <div className="flex items-center gap-3">
            {/* Indikator auto-refresh */}
            <button
              onClick={() => fetchData(true)}
              className="hidden items-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-900 px-3 py-1 text-xs text-zinc-400 transition hover:border-zinc-600 hover:text-zinc-200 sm:inline-flex"
            >
              <RefreshCw className={`h-3 w-3 ${refreshing ? "animate-spin" : ""}`} />
              {formatDate(lastRefresh.toISOString())}
            </button>
            <span className="hidden items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300 sm:inline-flex">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
              Live
            </span>
            <form action="/api/auth/logout" method="post" className="lg:hidden">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-300"
              >
                <LogOut className="h-3.5 w-3.5" /> Keluar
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
                  Sistem deteksi brute force aktif. Data diperbarui otomatis setiap 10 detik.
                </p>
              </div>
              <div className="shrink-0 rounded-xl border border-zinc-800 bg-zinc-950/70 px-4 py-3 font-mono text-xs text-zinc-400">
                <div className="flex items-center gap-2 text-zinc-300">
                  <Server className="h-3.5 w-3.5 text-emerald-400" />
                  <span>uas-kejarkom</span>
                </div>
                <div className="mt-1 text-[11px] text-zinc-500">
                  Threshold: 5 gagal / 60 detik → blokir 5 menit
                </div>
              </div>
            </div>
          </section>

          {/* Stat Cards */}
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { label: "Total Percobaan", value: stats.total, icon: Activity, color: "text-zinc-300", bg: "border-zinc-800 bg-zinc-950" },
              { label: "Login Berhasil", value: stats.success, icon: UserCheck, color: "text-emerald-400", bg: "border-emerald-500/20 bg-emerald-950/30" },
              { label: "Login Gagal", value: stats.failed, icon: XCircle, color: "text-red-400", bg: "border-red-500/20 bg-red-950/30" },
              { label: "IP Diblokir", value: blockedIps.length, icon: Lock, color: "text-orange-400", bg: "border-orange-500/20 bg-orange-950/30" },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <div key={card.label} className={`rounded-2xl border p-5 ${card.bg}`}>
                  <Icon className={`h-5 w-5 ${card.color}`} />
                  <p className="mt-3 text-3xl font-bold text-white">{card.value}</p>
                  <p className="mt-1 text-xs text-zinc-400">{card.label}</p>
                </div>
              );
            })}
          </section>

          {/* Log Table + Right Column */}
          <section className="grid gap-6 lg:grid-cols-3">
            {/* Log Table */}
            <div className="lg:col-span-2 rounded-2xl border border-zinc-800/80 bg-zinc-900/60">
              <div className="flex items-center gap-2.5 border-b border-zinc-800/80 px-5 py-4">
                <Activity className="h-4 w-4 text-emerald-400" />
                <h3 className="text-sm font-semibold text-white">
                  Log Percobaan Login Terbaru
                </h3>
                <span className="ml-auto text-xs text-zinc-500">{stats.total} entri</span>
              </div>
              <div className="overflow-x-auto">
                {logs.length === 0 ? (
                  <div className="px-5 py-10 text-center text-sm text-zinc-500">
                    Belum ada percobaan login yang tercatat.
                  </div>
                ) : (
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-zinc-800/60 text-left text-xs uppercase tracking-wider text-zinc-500">
                        <th className="px-5 py-3">Waktu</th>
                        <th className="px-5 py-3">IP</th>
                        <th className="px-5 py-3">Email</th>
                        <th className="px-5 py-3">Browser / Tool</th>
                        <th className="px-5 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800/40">
                      {logs.map((log) => {
                        // Deteksi apakah dari script/tool otomatis
                        const isBot =
                          log.user_agent
                            ? /python|curl|hydra|bot|simulator|script|go-http|java|libwww/i.test(log.user_agent)
                            : false;
                        const isAttack = log.status === "blocked" || (log.status === "failed" && isBot);

                        return (
                          <tr
                            key={log.id}
                            className={`transition-colors ${
                              isAttack
                                ? "bg-red-500/5 hover:bg-red-500/10 border-l-2 border-l-red-500/50"
                                : "hover:bg-zinc-800/30"
                            }`}
                          >
                            <td className="px-5 py-3 font-mono text-xs text-zinc-400 whitespace-nowrap">
                              {formatDate(log.created_at)}
                            </td>
                            <td className="px-5 py-3 font-mono text-xs text-zinc-300">
                              {log.ip_address}
                            </td>
                            <td className="px-5 py-3 text-xs text-zinc-300 max-w-[140px] truncate">
                              {log.email}
                            </td>
                            <td className="px-5 py-3 text-xs max-w-[160px]">
                              {log.user_agent ? (
                                <span
                                  className={`truncate block ${
                                    isBot ? "text-orange-300 font-medium" : "text-zinc-500"
                                  }`}
                                  title={log.user_agent}
                                >
                                  {isBot ? "⚠ " : ""}{log.user_agent.length > 30
                                    ? log.user_agent.slice(0, 30) + "…"
                                    : log.user_agent}
                                </span>
                              ) : (
                                <span className="text-zinc-600">—</span>
                              )}
                            </td>
                            <td className="px-5 py-3">
                              <StatusBadge status={log.status} />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </div>

            {/* Right Column */}
            <div className="space-y-6">
              {/* Top IP Paling Sering Gagal */}
              <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/60">
                <div className="flex items-center gap-2.5 border-b border-zinc-800/80 px-5 py-4">
                  <TrendingUp className="h-4 w-4 text-red-400" />
                  <h3 className="text-sm font-semibold text-white">Top IP Gagal Login</h3>
                </div>
                {topIps.length === 0 ? (
                  <div className="px-5 py-6 text-center text-xs text-zinc-500">
                    Belum ada data.
                  </div>
                ) : (
                  <ul className="divide-y divide-zinc-800/40">
                    {topIps.map((item, i) => (
                      <li key={item.ip} className="flex items-center gap-3 px-5 py-3">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-zinc-800 text-[10px] font-bold text-zinc-400">
                          {i + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-mono text-xs font-semibold text-zinc-200">
                            {item.ip}
                          </p>
                          {/* Progress bar */}
                          <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-zinc-800">
                            <div
                              className="h-1 rounded-full bg-red-500/70"
                              style={{
                                width: `${Math.min(100, (item.count / (topIps[0]?.count || 1)) * 100)}%`,
                              }}
                            />
                          </div>
                        </div>
                        <span className="shrink-0 rounded-md border border-red-500/20 bg-red-500/10 px-2 py-0.5 text-[11px] font-medium text-red-300">
                          {item.count}x
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* IP yang diblokir */}
              <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/60">
                <div className="flex items-center gap-2.5 border-b border-zinc-800/80 px-5 py-4">
                  <ShieldAlert className="h-4 w-4 text-orange-400" />
                  <h3 className="text-sm font-semibold text-white">IP Aktif Diblokir</h3>
                  <span className="ml-auto text-xs text-zinc-500">{blockedIps.length}</span>
                </div>
                {blockedIps.length === 0 ? (
                  <div className="px-5 py-6 text-center text-xs text-zinc-500">
                    Tidak ada IP yang sedang diblokir.
                  </div>
                ) : (
                  <ul className="divide-y divide-zinc-800/40">
                    {blockedIps.map((b) => (
                      <li key={b.ip_address} className="px-5 py-3">
                        <p className="font-mono text-xs font-semibold text-orange-300">
                          {b.ip_address}
                        </p>
                        <p className="mt-0.5 text-[11px] text-zinc-500">{b.reason}</p>
                        <p className="mt-0.5 text-[11px] text-zinc-600">
                          Buka blokir: {formatDate(b.unblock_at)}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Informasi Sesi */}
              <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/60 p-5">
                <div className="mb-3 flex items-center gap-2.5">
                  <KeyRound className="h-4 w-4 text-emerald-400" />
                  <h3 className="text-sm font-semibold text-white">Sesi Akun</h3>
                </div>
                <dl className="divide-y divide-zinc-800/60 text-xs">
                  <div className="flex justify-between gap-2 py-2">
                    <dt className="text-zinc-400">Email</dt>
                    <dd className="max-w-[150px] truncate text-zinc-200">{email}</dd>
                  </div>
                  <div className="flex justify-between gap-2 py-2">
                    <dt className="text-zinc-400">Login Terakhir</dt>
                    <dd className="text-zinc-200">{formatDate(lastSignIn)}</dd>
                  </div>
                  <div className="flex justify-between gap-2 py-2">
                    <dt className="text-zinc-400">Akun Dibuat</dt>
                    <dd className="text-zinc-200">{formatDate(createdAt)}</dd>
                  </div>
                </dl>
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
