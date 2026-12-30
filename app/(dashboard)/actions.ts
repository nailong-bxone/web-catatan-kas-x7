"use server";

import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile, requireRole, logAudit } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function resetSaldoAction() {
  const profile = await getCurrentProfile();
  requireRole(profile, ["admin"]);

  const supabase = await createClient();
  const now = new Date().toISOString();

  const { data: existing, error: fetchError } = await supabase.from("cash_settings").select("id").limit(1).maybeSingle();

  if (fetchError) {
    redirect("/dashboard?error=gagal_reset_saldo");
  }

  if (existing?.id) {
    const { error: updateError } = await supabase.from("cash_settings").update({ saldo_reset_at: now, updated_at: now }).eq("id", existing.id);
    if (updateError) {
      redirect("/dashboard?error=gagal_reset_saldo");
    }
  } else {
    const { error: insertError } = await supabase.from("cash_settings").insert({ frekuensi: "mingguan", nominal: 10000, saldo_reset_at: now });
    if (insertError) {
      redirect("/dashboard?error=gagal_reset_saldo");
    }
  }

  revalidatePath("/dashboard");
}