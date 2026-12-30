"use server";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile, requireRole, logAudit } from "@/lib/auth";
import { isValidDate, isValidUuid, parsePositiveAmount, sanitizeText } from "@/lib/validation";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function tambahPemasukanAction(formData: FormData) {
  const actor = await getCurrentProfile();
  requireRole(actor, ["admin", "bendahara"]);

  const sumber = sanitizeText(formData.get("sumber"), 200);
  const kategori = sanitizeText(formData.get("kategori") || "Lainnya", 60);
  const nominal = parsePositiveAmount(formData.get("nominal"));
  const tanggal = sanitizeText(formData.get("tanggal") || new Date().toISOString().slice(0, 10), 10);
  const accountIdRaw = sanitizeText(formData.get("account_id"), 64);
  const redirectTo = sanitizeText(formData.get("redirect_to"), 30) === "/transaksi" ? "/transaksi" : "/pemasukan";

  if (!sumber || nominal === null || !isValidDate(tanggal)) {
    redirect(`${redirectTo}?error=data_tidak_valid`);
  }

  const supabase = await createClient();
  const payload: Record<string, unknown> = { sumber, kategori, nominal, tanggal, dicatat_oleh: actor.id };
  if (accountIdRaw && isValidUuid(accountIdRaw)) {
    payload.account_id = accountIdRaw;
  }

  const { error } = await supabase.from("income").insert(payload);
  if (error) redirect(`${redirectTo}?error=gagal_simpan`);

  await logAudit(actor.id, "tambah_pemasukan", { sumber, nominal });

  revalidatePath("/pemasukan");
  revalidatePath("/transaksi");
  revalidatePath("/dashboard");
  revalidatePath("/iuran");
}

// Hanya Admin yang boleh mengedit riwayat pemasukan yang sudah tersimpan
export async function editPemasukanAction(formData: FormData) {
  const actor = await getCurrentProfile();
  requireRole(actor, ["admin"]);

  const id = sanitizeText(formData.get("id"), 64);
  const sumber = sanitizeText(formData.get("sumber"), 200);
  const kategori = sanitizeText(formData.get("kategori") || "Lainnya", 60);
  const nominal = parsePositiveAmount(formData.get("nominal"));
  const tanggal = sanitizeText(formData.get("tanggal"), 10);

  if (!isValidUuid(id) || !sumber || nominal === null || !isValidDate(tanggal)) {
    redirect("/pemasukan?error=data_tidak_valid");
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("income")
    .update({ sumber, kategori, nominal, tanggal })
    .eq("id", id);
  if (error) redirect("/pemasukan?error=gagal_simpan");

  await logAudit(actor.id, "edit_pemasukan", { id, sumber, nominal });

  revalidatePath("/pemasukan");
  revalidatePath("/dashboard");
}

// Hanya admin yang boleh menghapus pencatatan pemasukan (soft delete -> masuk Trash)
export async function hapusPemasukanAction(formData: FormData) {
  const actor = await getCurrentProfile();
  requireRole(actor, ["admin"]);

  const id = sanitizeText(formData.get("id"), 64);
  if (!isValidUuid(id)) {
    redirect("/pemasukan?error=data_tidak_valid");
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("income")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id);
  if (error) redirect("/pemasukan?error=gagal_hapus");

  await logAudit(actor.id, "hapus_pemasukan", { id });

  revalidatePath("/pemasukan");
  revalidatePath("/dashboard");
  revalidatePath("/trash");
}
