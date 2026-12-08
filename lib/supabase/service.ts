/**
 * Supabase client dengan service_role key.
 * HANYA dipakai di server-side (API routes, Server Components).
 * Jangan pernah import file ini dari komponen client.
 *
 * Service role key melewati Row Level Security sehingga bisa
 * menulis ke tabel login_logs dan blocked_ips.
 */
import { createClient } from "@supabase/supabase-js";

export function createServiceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY wajib diisi di .env.local"
    );
  }

  return createClient(url, key, {
    auth: {
      // Service client tidak perlu menyimpan sesi pengguna
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
