import { createClient as createSupabaseClient } from "@supabase/supabase-js";

// HANYA dipakai di server actions untuk operasi admin (buat/hapus akun auth user).
// Memakai SERVICE ROLE KEY yang bypass RLS -> jangan pernah import file ini di komponen client.
export function createAdminClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );
}
