import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import type { Profile, Role } from "@/lib/types";

// Ambil profil user yang sedang login. Jika akun sudah dinonaktifkan,
// paksa logout dan lempar ke halaman login dengan pesan error.
export async function getCurrentProfile(): Promise<Profile> {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .is("deleted_at", null)
    .single();

  if (!profile) {
    await supabase.auth.signOut();
    redirect("/login?error=akun_tidak_ditemukan");
  }

  if (profile.status === "nonaktif") {
    await supabase.auth.signOut();
    redirect("/login?error=akun_nonaktif");
  }

  return profile as Profile;
}

export function requireRole(profile: Profile, allowed: Role[]) {
  if (!allowed.includes(profile.role)) {
    redirect("/dashboard?error=akses_ditolak");
  }
}

export async function logAudit(actorId: string, aksi: string, detail: Record<string, unknown> = {}) {
  const supabase = await createClient();
  const { error } = await supabase.from("audit_log").insert({ actor_id: actorId, aksi, detail });
  if (error) {
    console.error("[audit_log] gagal menyimpan log:", error.message);
  }
}
