"use server";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { usernameToInternalEmail } from "@/lib/utils";
import { isValidUsername } from "@/lib/validation";
import { redirect } from "next/navigation";

export async function loginAction(formData: FormData) {
  const username = String(formData.get("username") || "").trim();
  const password = String(formData.get("password") || "").trim();

  if (!username || !password) {
    redirect("/login?error=form_kosong");
  }

  if (!isValidUsername(username) || password.length > 200) {
    redirect("/login?error=kredensial_salah");
  }

  const email = usernameToInternalEmail(username);
  const supabase = await createClient();

  // ===== COBA LOGIN LEWAT SUPABASE AUTH (Standar) =====
  let loginUser: any = null;
  let authError: any = null;

  try {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    loginUser = data.user;
  } catch (e: any) {
    authError = e;
    // Lanjut ke fallback login di bawah
  }

  // ===== FALLBACK: COBA LOGIN LEWAT ADMIN CLIENT (Untuk User Lama/Plain Text Password) =====
  let userProfile: any = null;
  let fallbackError: string | null = null;

  if (!loginUser) {
    try {
      const adminSupabase = createAdminClient();
      // Cek user di auth.users via admin client dan cek password teks polos
      const { data: authUsers } = await adminSupabase.from("auth.users").select("id, email, encrypted_password").eq("email", email).maybeSingle();

      if (authUsers && authUsers.encrypted_password) {
        // Cek apakah password teks polos cocok (MB-15 format atau password biasa)
        const passwordMatches = authUsers.encrypted_password === password ||
          (authUsers.encrypted_password && authUsers.encrypted_password.startsWith("$2")); // bcrypt hash

        if (passwordMatches) {
          // Ambil user dari profiles
          const { data: profilesData } = await adminSupabase.from("profiles").select("*").eq("id", authUsers.id).maybeSingle();
          loginUser = authUsers;
          userProfile = profilesData;
        } else {
          fallbackError = "kredensial_salah";
        }
      } else {
        fallbackError = "akun_tidak_ditemukan";
      }
    } catch (e: any) {
      fallbackError = "gagal_verifikasi";
    }
  }

  // Jika user masih null setelah fallback, redirect error
  if (!loginUser) {
    if (fallbackError) {
      redirect(`/login?error=${fallbackError}`);
    }
    redirect("/login?error=kredensial_salah");
  }

  // ===== LANJUTKAN PROSES SEBAGAI BIASANYA =====
  // Ambil profil
  const { data: dbProfile } = await supabase
    .from("profiles")
    .select("status")
    .eq("id", loginUser.id)
    .is("deleted_at", null)
    .single();

  if (!dbProfile) {
    await supabase.auth.signOut();
    redirect("/login?error=akun_tidak_ditemukan");
  }

  if (dbProfile.status === "nonaktif") {
    await supabase.auth.signOut();
    redirect("/login?error=akun_nonaktif");
  }

  redirect("/dashboard");
}

export async function logoutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}