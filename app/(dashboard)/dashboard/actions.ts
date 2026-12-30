"use server";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile, requireRole, logAudit } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

// Reset saldo TIDAK menghapus riwayat transaksi. Ini hanya menandai titik awal
// perhitungan saldo berjalan (saldo_reset_at), jadi laporan & histori lama tetap aman.
export async function resetSaldoAction() {
  const profile = await getCurrentProfile();
  requireRole(profile, ["admin"]);

  const supabase = await createClient();
  const now = new Date().toISOString();

  const { data: existing } = await supabase.from("cash_settings").select("id").limit(1).maybeSingle();
  const { error } = existing
    ? await supabase.from("cash_settings").update({ saldo_reset_at: now, updated_at: now }).eq("id", existing.id)
    : await supabase.from("cash_settings").insert({ frekuensi: "mingguan", nominal: 10000, saldo_reset_at: now });

  if (error) {
    redirect("/dashboard?error=gagal_reset_saldo");
  }

  await logAudit(profile.id, "reset_saldo", { pada: now });
  revalidatePath("/dashboard");
}
