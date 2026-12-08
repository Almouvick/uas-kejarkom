-- ============================================================
-- Migration: Tabel untuk sistem deteksi brute force
-- Jalankan di Supabase SQL Editor
-- ============================================================

-- Tabel pencatat setiap percobaan login
CREATE TABLE IF NOT EXISTS public.login_logs (
  id          BIGSERIAL PRIMARY KEY,
  ip_address  TEXT        NOT NULL,
  email       TEXT        NOT NULL,
  status      TEXT        NOT NULL CHECK (status IN ('success', 'failed', 'blocked')),
  user_agent  TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index untuk query cepat saat deteksi: cari percobaan dari IP tertentu
CREATE INDEX IF NOT EXISTS idx_login_logs_ip_created
  ON public.login_logs (ip_address, created_at DESC);

-- Index untuk query per email
CREATE INDEX IF NOT EXISTS idx_login_logs_email_created
  ON public.login_logs (email, created_at DESC);

-- Tabel daftar IP yang diblokir sementara
CREATE TABLE IF NOT EXISTS public.blocked_ips (
  id           BIGSERIAL PRIMARY KEY,
  ip_address   TEXT        NOT NULL UNIQUE,
  reason       TEXT,
  blocked_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  unblock_at   TIMESTAMPTZ NOT NULL,           -- kapan blokir berakhir
  notified     BOOLEAN     NOT NULL DEFAULT FALSE
);

CREATE INDEX IF NOT EXISTS idx_blocked_ips_ip
  ON public.blocked_ips (ip_address);

-- ============================================================
-- Row Level Security: tabel ini hanya boleh diakses server
-- ============================================================
ALTER TABLE public.login_logs   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blocked_ips  ENABLE ROW LEVEL SECURITY;

-- Hanya service_role (server-side) yang boleh read/write
CREATE POLICY "service_role only - login_logs"
  ON public.login_logs
  USING (auth.role() = 'service_role');

CREATE POLICY "service_role only - blocked_ips"
  ON public.blocked_ips
  USING (auth.role() = 'service_role');
