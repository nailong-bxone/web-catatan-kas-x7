"use server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentProfile, requireRole, logAudit } from "@/lib/auth";
import {
  ALLOWED_ACCOUNT_TYPES,
  ALLOWED_FREKUENSI,
  ALLOWED_IURAN_STATUSES,
  assertOneOf,
  isValidDate,
  isValidHexColor,
  isValidUuid,
  parseIntInRange,
  parseNonNegativeAmount,
  parsePositiveAmount,
  sanitizeText
} from "@/lib/validation";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

async function getAuthoritativeNominal(supabase: Awaited<ReturnType<typeof createClient>>): Promise<number> {
  const { data: setting } = await supabase.from("cash_settings").select("nominal").limit(1).maybeSingle();
  const val = Number(setting?.nominal);
  return Number.isFinite(val) && val > 0 ? val : 10000;
}

export async function togglePembayaranAction(formData: FormData) {
  const actor = await getCurrentProfile();
  requireRole(actor, ["admin", "bendahara"]);

  const profile_id = sanitizeText(formData.get("profile_id"), 64);
  const tahun = parseIntInRange(formData.get("tahun"), 2000, 2100);
  const bulan = parseIntInRange(formData.get("bulan"), 1, 12);
  const minggu = parseIntInRange(formData.get("minggu") || "1", 1, 4);
  const statusBaru = sanitizeText(formData.get("status_baru"), 20);

  if (
    !isValidUuid(profile_id) ||
    tahun === null ||
    bulan === null ||
    minggu === null ||
    !assertOneOf(statusBaru, ALLOWED_IURAN_STATUSES)
  ) {
    redirect("/iuran?error=data_tidak_valid");
  }

  const supabase = await createClient();
  // Ambil nominal resmi dari server (jangan percaya hidden input client)
  const nominal = await getAuthoritativeNominal(supabase);
  const now = new Date().toISOString();

  const { data: existing } = await supabase
    .from("iuran_payments")
    .select("id, status, nominal")
    .match({ profile_id, tahun, bulan, minggu })
    .maybeSingle();

  let paymentId: string;
  const previousStatus = existing?.status || "belum_lunas";

  if (existing) {
    const { error } = await supabase
      .from("iuran_payments")
      .update({
        status: statusBaru,
        nominal: statusBaru === "lunas" ? nominal : existing.nominal,
        paid_at: statusBaru === "lunas" ? now : null,
        updated_by: actor.id
      })
      .eq("id", existing.id);
    if (error) redirect("/iuran?error=gagal_update_iuran");
    paymentId = existing.id;
  } else {
    const { data: inserted, error } = await supabase
      .from("iuran_payments")
      .insert({
        profile_id,
        tahun,
        bulan,
        minggu,
        nominal,
        status: statusBaru,
        paid_at: statusBaru === "lunas" ? now : null,
        updated_by: actor.id
      })
      .select("id")
      .single();
    if (error || !inserted) redirect("/iuran?error=gagal_update_iuran");
    paymentId = inserted.id;
  }

  const { data: student } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", profile_id)
    .maybeSingle();

  const labelNama = student?.full_name ? ` - ${student.full_name}` : "";

  // Cegah double counting: hanya catat income saat status benar-benar berubah ke lunas
  if (statusBaru === "lunas" && previousStatus !== "lunas") {
    const { error: incErr } = await supabase.from("income").insert({
      sumber: `Iuran kas bulan ${bulan}/${tahun}${labelNama}`,
      kategori: "Iuran Kas",
      nominal,
      tanggal: now.slice(0, 10),
      iuran_payment_id: paymentId,
      dicatat_oleh: actor.id
    });
    if (incErr) {
      console.error("[iuran] gagal insert income:", incErr.message);
    }
  } else if (statusBaru === "belum_lunas" && previousStatus === "lunas") {
    // Batalkan catatan pemasukan terkait agar saldo tetap sinkron (tercatat di audit_log)
    const admin = createAdminClient();
    await admin
      .from("income")
      .update({ deleted_at: now })
      .eq("iuran_payment_id", paymentId)
      .is("deleted_at", null);
  }

  await logAudit(actor.id, "update_status_iuran", { profile_id, tahun, bulan, minggu, statusBaru, nominal });

  revalidatePath("/iuran");
  revalidatePath("/dashboard");
  revalidatePath("/pemasukan");
  revalidatePath("/transaksi");
}

export async function bayarSekaligusAction(formData: FormData) {
  const actor = await getCurrentProfile();
  requireRole(actor, ["admin", "bendahara"]);

  const profile_id = sanitizeText(formData.get("profile_id"), 64);
  const tahun = parseIntInRange(formData.get("tahun"), 2000, 2100);
  const bulan = parseIntInRange(formData.get("bulan"), 1, 12);

  if (!isValidUuid(profile_id) || tahun === null || bulan === null) {
    redirect("/iuran?error=data_tidak_valid");
  }

  const supabase = await createClient();
  const nominal = await getAuthoritativeNominal(supabase);
  const now = new Date().toISOString();
  const today = now.slice(0, 10);

  let paidCount = 0;

  for (let minggu = 1; minggu <= 4; minggu++) {
    const { data: existing } = await supabase
      .from("iuran_payments")
      .select("id, status")
      .match({ profile_id, tahun, bulan, minggu })
      .maybeSingle();

    if (existing?.status === "lunas") continue;

    let paymentId: string;
    if (existing) {
      const { error } = await supabase
        .from("iuran_payments")
        .update({ status: "lunas", nominal, paid_at: now, updated_by: actor.id })
        .eq("id", existing.id);
      if (error) continue;
      paymentId = existing.id;
    } else {
      const { data: inserted, error } = await supabase
        .from("iuran_payments")
        .insert({
          profile_id,
          tahun,
          bulan,
          minggu,
          nominal,
          status: "lunas",
          paid_at: now,
          updated_by: actor.id
        })
        .select("id")
        .single();
      if (error || !inserted) continue;
      paymentId = inserted.id;
    }

    paidCount++;
    await supabase.from("income").insert({
      sumber: `Iuran kas minggu ke-${minggu} (${bulan}/${tahun})`,
      kategori: "Iuran Kas",
      nominal,
      tanggal: today,
      iuran_payment_id: paymentId,
      dicatat_oleh: actor.id
    });
  }

  await logAudit(actor.id, "bayar_sekaligus", { profile_id, tahun, bulan, minggu_dibayar: paidCount });
  revalidatePath("/iuran");
  revalidatePath("/dashboard");
  revalidatePath("/pemasukan");
  revalidatePath("/transaksi");
}

export async function updateMasterKasAction(formData: FormData) {
  const actor = await getCurrentProfile();
  requireRole(actor, ["admin", "bendahara"]);

  const frekuensi = sanitizeText(formData.get("frekuensi"), 20);
  const nominal = parsePositiveAmount(formData.get("nominal"));

  if (!assertOneOf(frekuensi, ALLOWED_FREKUENSI) || nominal === null) {
    redirect("/iuran?error=data_tidak_valid");
  }

  const supabase = await createClient();
  const { data: existing } = await supabase.from("cash_settings").select("id").limit(1).maybeSingle();

  const { error } = existing
    ? await supabase.from("cash_settings").update({ frekuensi, nominal, updated_at: new Date().toISOString() }).eq("id", existing.id)
    : await supabase.from("cash_settings").insert({ frekuensi, nominal });

  if (error) redirect("/iuran?error=gagal_update_master");

  await logAudit(actor.id, "ubah_master_kas", { frekuensi, nominal });
  revalidatePath("/iuran");
}

// ===== SUMBER DANA (ACCOUNTS) =====

export async function tambahAkunAction(formData: FormData) {
  const actor = await getCurrentProfile();
  requireRole(actor, ["admin", "bendahara"]);

  const nama = sanitizeText(formData.get("nama"), 100);
  const tipe = sanitizeText(formData.get("tipe") || "tunai", 20);
  const saldo_awal = parseNonNegativeAmount(formData.get("saldo_awal") || "0");
  const nomor_referensi = sanitizeText(formData.get("nomor_referensi"), 60) || null;

  if (!nama || !assertOneOf(tipe, ALLOWED_ACCOUNT_TYPES) || saldo_awal === null) {
    redirect("/iuran?error=data_tidak_valid");
  }

  const supabase = await createClient();
  const { error } = await supabase.from("accounts").insert({ nama, tipe, saldo_awal, nomor_referensi });
  if (error) redirect("/iuran?error=gagal_simpan_akun");

  await logAudit(actor.id, "tambah_sumber_dana", { nama, tipe, saldo_awal });
  revalidatePath("/iuran");
  revalidatePath("/dashboard");
  revalidatePath("/transaksi");
}

export async function hapusAkunAction(formData: FormData) {
  const actor = await getCurrentProfile();
  requireRole(actor, ["admin"]);

  const id = sanitizeText(formData.get("id"), 64);
  if (!isValidUuid(id)) redirect("/iuran?error=data_tidak_valid");

  const supabase = await createClient();
  const { error } = await supabase.from("accounts").delete().eq("id", id);
  if (error) redirect("/iuran?error=gagal_simpan_akun");

  await logAudit(actor.id, "hapus_sumber_dana", { id });
  revalidatePath("/iuran");
}

// ===== TARGET DANA KELAS (SAVINGS / GOALS) =====

export async function tambahGoalAction(formData: FormData) {
  const actor = await getCurrentProfile();
  requireRole(actor, ["admin", "bendahara"]);

  const nama = sanitizeText(formData.get("nama"), 120);
  const target_nominal = parsePositiveAmount(formData.get("target_nominal"));
  const terkumpul_nominal = parseNonNegativeAmount(formData.get("terkumpul_nominal") || "0");
  const deadlineRaw = sanitizeText(formData.get("deadline"), 10);
  const deadline = deadlineRaw && isValidDate(deadlineRaw) ? deadlineRaw : null;
  const warnaRaw = sanitizeText(formData.get("warna") || "#3e7d26", 7);
  const warna = isValidHexColor(warnaRaw) ? warnaRaw : "#3e7d26";

  if (!nama || target_nominal === null || terkumpul_nominal === null) {
    redirect("/iuran?error=data_tidak_valid");
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("class_goals")
    .insert({ nama, target_nominal, terkumpul_nominal, deadline, warna });
  if (error) redirect("/iuran?error=gagal_simpan_target");

  await logAudit(actor.id, "tambah_target_kelas", { nama, target_nominal });
  revalidatePath("/iuran");
}

export async function updateGoalProgressAction(formData: FormData) {
  const actor = await getCurrentProfile();
  requireRole(actor, ["admin", "bendahara"]);

  const id = sanitizeText(formData.get("id"), 64);
  const terkumpul_nominal = parseNonNegativeAmount(formData.get("terkumpul_nominal"));

  if (!isValidUuid(id) || terkumpul_nominal === null) {
    redirect("/iuran?error=data_tidak_valid");
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("class_goals")
    .update({ terkumpul_nominal })
    .eq("id", id);
  if (error) redirect("/iuran?error=gagal_simpan_target");

  await logAudit(actor.id, "update_target_kelas", { id, terkumpul_nominal });
  revalidatePath("/iuran");
}

export async function hapusGoalAction(formData: FormData) {
  const actor = await getCurrentProfile();
  requireRole(actor, ["admin"]);

  const id = sanitizeText(formData.get("id"), 64);
  if (!isValidUuid(id)) redirect("/iuran?error=data_tidak_valid");

  const supabase = await createClient();
  const { error } = await supabase.from("class_goals").delete().eq("id", id);
  if (error) redirect("/iuran?error=gagal_simpan_target");

  await logAudit(actor.id, "hapus_target_kelas", { id });
  revalidatePath("/iuran");
}
