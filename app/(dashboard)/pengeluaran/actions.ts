"use server";
import { randomUUID } from "crypto";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentProfile, requireRole, logAudit } from "@/lib/auth";
import {
  ALLOWED_EXPENSE_DECISIONS,
  assertOneOf,
  isValidDate,
  isValidUuid,
  parsePositiveAmount,
  sanitizeText,
  validateUploadedFile
} from "@/lib/validation";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

const BATAS_PERLU_APPROVAL = 100000; // di atas nominal ini wajib di-approve dulu

async function uploadBukti(file: File | null): Promise<{ ok: true; url: string | null } | { ok: false; error: string }> {
  const validated = await validateUploadedFile(file, { allowPdf: true });
  if (!validated.ok) return validated;
  if (!validated.file) return { ok: true, url: null };

  const admin = createAdminClient();
  const path = `${Date.now()}-${randomUUID()}.${validated.file.ext}`;
  const { error } = await admin.storage.from("bukti-pengeluaran").upload(path, validated.file.buffer, {
    contentType: validated.file.contentType
  });
  if (error) return { ok: false, error: "gagal_upload_bukti" };

  const { data } = admin.storage.from("bukti-pengeluaran").getPublicUrl(path);
  return { ok: true, url: data.publicUrl };
}

export async function tambahPengeluaranAction(formData: FormData) {
  const actor = await getCurrentProfile();
  requireRole(actor, ["admin", "bendahara"]);

  const kategori = sanitizeText(formData.get("kategori") || "Lainnya", 60);
  const deskripsi = sanitizeText(formData.get("deskripsi"), 300);
  const nominal = parsePositiveAmount(formData.get("nominal"));
  const tanggal = sanitizeText(formData.get("tanggal") || new Date().toISOString().slice(0, 10), 10);
  const bukti = formData.get("bukti") as File | null;
  const ocr_text = sanitizeText(formData.get("ocr_text"), 5000) || null;
  const accountIdRaw = sanitizeText(formData.get("account_id"), 64);
  const redirectTo = sanitizeText(formData.get("redirect_to"), 30) === "/transaksi" ? "/transaksi" : "/pengeluaran";

  if (!deskripsi || nominal === null || !isValidDate(tanggal)) {
    redirect(`${redirectTo}?error=data_tidak_valid`);
  }

  const uploadResult = await uploadBukti(bukti);
  if (!uploadResult.ok) {
    redirect(`${redirectTo}?error=${uploadResult.error}`);
  }

  const status = nominal > BATAS_PERLU_APPROVAL ? "pending" : "approved";

  const supabase = await createClient();
  const payload: Record<string, unknown> = {
    kategori,
    deskripsi,
    nominal,
    tanggal,
    bukti_url: uploadResult.url,
    status,
    diajukan_oleh: actor.id
  };
  if (ocr_text) {
    payload.ocr_text = ocr_text;
  }
  if (accountIdRaw && isValidUuid(accountIdRaw)) {
    payload.account_id = accountIdRaw;
  }

  const { error } = await supabase.from("expenses").insert(payload);
  if (error) redirect(`${redirectTo}?error=gagal_simpan`);

  await logAudit(actor.id, "ajukan_pengeluaran", { deskripsi, nominal, status });

  revalidatePath("/pengeluaran");
  revalidatePath("/transaksi");
  revalidatePath("/dashboard");
  revalidatePath("/iuran");
}

// Hanya Admin yang boleh mengedit riwayat pengeluaran yang sudah tersimpan
export async function editPengeluaranAction(formData: FormData) {
  const actor = await getCurrentProfile();
  requireRole(actor, ["admin"]);

  const id = sanitizeText(formData.get("id"), 64);
  const deskripsi = sanitizeText(formData.get("deskripsi"), 300);
  const nominal = parsePositiveAmount(formData.get("nominal"));
  const tanggal = sanitizeText(formData.get("tanggal"), 10);
  const kategori = sanitizeText(formData.get("kategori") || "Lainnya", 60);

  if (!isValidUuid(id) || !deskripsi || nominal === null || !isValidDate(tanggal)) {
    redirect("/pengeluaran?error=data_tidak_valid");
  }

  const supabase = await createClient();
  const updates: Record<string, unknown> = { deskripsi, nominal, tanggal, kategori };

  // Cegah bendahara bypass approval dengan menaikkan nominal setelah approved
  if (actor.role !== "admin" && nominal > BATAS_PERLU_APPROVAL) {
    updates.status = "pending";
    updates.disetujui_oleh = null;
  }

  const { error } = await supabase.from("expenses").update(updates).eq("id", id);
  if (error) redirect("/pengeluaran?error=gagal_simpan");

  await logAudit(actor.id, "edit_pengeluaran", { id, deskripsi, nominal });

  revalidatePath("/pengeluaran");
  revalidatePath("/dashboard");
}

// Hanya Admin yang boleh menyetujui/menolak pengeluaran pending
export async function approvePengeluaranAction(formData: FormData) {
  const actor = await getCurrentProfile();
  requireRole(actor, ["admin"]);

  const id = sanitizeText(formData.get("id"), 64);
  const keputusan = sanitizeText(formData.get("keputusan"), 20);

  if (!isValidUuid(id) || !assertOneOf(keputusan, ALLOWED_EXPENSE_DECISIONS)) {
    redirect("/pengeluaran?error=data_tidak_valid");
  }

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("expenses")
    .select("diajukan_oleh, status")
    .eq("id", id)
    .maybeSingle();

  if (!existing) redirect("/pengeluaran?error=data_tidak_valid");

  // Cegah bendahara menyetujui pengajuannya sendiri (dual control)
  if (actor.role !== "admin" && keputusan === "approved" && existing.diajukan_oleh === actor.id) {
    redirect("/pengeluaran?error=tidak_bisa_approve_sendiri");
  }

  const { error } = await supabase
    .from("expenses")
    .update({ status: keputusan, disetujui_oleh: actor.id })
    .eq("id", id);
  if (error) redirect("/pengeluaran?error=gagal_approve");

  await logAudit(actor.id, keputusan === "approved" ? "setujui_pengeluaran" : "tolak_pengeluaran", { id });

  revalidatePath("/pengeluaran");
  revalidatePath("/dashboard");
}

// Hanya admin yang boleh menghapus riwayat pengeluaran / bukti (soft delete -> Trash)
export async function hapusPengeluaranAction(formData: FormData) {
  const actor = await getCurrentProfile();
  requireRole(actor, ["admin"]);

  const id = sanitizeText(formData.get("id"), 64);
  if (!isValidUuid(id)) {
    redirect("/pengeluaran?error=data_tidak_valid");
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("expenses")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id);
  if (error) redirect("/pengeluaran?error=gagal_hapus");

  await logAudit(actor.id, "hapus_pengeluaran", { id });

  revalidatePath("/pengeluaran");
  revalidatePath("/dashboard");
  revalidatePath("/trash");
}
