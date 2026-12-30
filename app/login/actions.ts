"use server";

import { createClient } from "@/lib/supabase/server";
import { usernameToInternalEmail } from "@/lib/utils";
import { isValidUsername } from "@/lib/validation";
import { redirect } from "next/navigation";

export async function loginAction(formData: FormData) {
  const username = String(formData.get("username") || "").trim();
  const password = String(formData.get("password") || "");

  if (!username || !password) {
    redirect("/login?error=form_kosong");
  }

  if (!isValidUsername(username) || password.length > 200) {
    redirect("/login?error=kredensial_salah");
  }

  const supabase = await createClient();
  const email = usernameToInternalEmail(username);

  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error || !data.user) {
    redirect("/login?error=kredensial_salah");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("status")
    .eq("id", data.user.id)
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

  redirect("/dashboard");
}

export async function logoutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
