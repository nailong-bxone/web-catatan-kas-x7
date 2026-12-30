"use server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentProfile, requireRole, logAudit } from "@/lib/auth";
import { usernameToInternalEmail } from "@/lib/utils";
import {
  ALLOWED_ROLES,
  ALLOWED_STATUSES,
  assertOneOf,
  isValidUsername,
  isValidUuid,
  sanitizeText,
  validateUploadedFile
} from "@/lib/validation";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

async function uploadPhotoIfAny(file: File | null, userId: string): Promise<{ ok: true; url: string | null } | { ok: false; error: string }> {
  const validated = await validateUploadedFile(file, { allowPdf: false });
  if (!validated.ok) return validated;
  if (!validated.file) return { ok: true, url: null };

  const admin = createAdminClient();
  const path = `${userId}/${Date.now()}.${validated.file.ext}`;
  const { error } = await admin.storage.from("avatars").upload(path, validated.file.buffer, {
    upsert: true,
    contentType: validated.file.contentType
  });
  if (error) return { ok: false, error: "gagal_upload_foto" };

  const { data } = admin.storage.from("avatars").getPublicUrl(path);
  return { ok: true, url: data.publicUrl };
}

export async function addMemberAction(formData: FormData) {
  const actor = await getCurrentProfile();
  requireRole(actor, ["admin"]);

  const full_name = sanitizeText(formData.get("full_name"), 120);
  const username = sanitizeText(formData.get("username"), 32).toLowerCase();
  const nis = sanitizeText(formData.get("nis"), 32);
  const password = String(formData.get("password") || "");
  const roleRaw = sanitizeText(formData.get("role") || "anggota", 20);
  const photo = formData.get("photo") as File | null;

  if (!full_name || !username || !nis || !password) {
    redirect("/member?error=form_kosong");
  }
  if (!isValidUsername(username)) {
    redirect("/member?error=username_tidak_valid");
  }
  if (password.length < 6 || password.length > 200) {
    redirect("/member?error=password_terlalu_pendek");
  }
  if (!assertOneOf(roleRaw, ALLOWED_ROLES)) {
    redirect("/member?error=role_tidak_valid");
  }

  // Validasi foto sebelum membuat akun auth agar tidak meninggalkan orphan user
  const photoCheck = await validateUploadedFile(photo, { allowPdf: false });
  if (!photoCheck.ok) {
    redirect(`/member?error=${photoCheck.error}`);
  }

  const admin = createAdminClient();
  const email = usernameToInternalEmail(username);

  const { data: created, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true
  });

  if (error || !created.user) {
    redirect("/member?error=gagal_buat_akun");
  }

  let photo_url: string | null = null;
  if (photoCheck.file) {
    const path = `${created.user.id}/${Date.now()}.${photoCheck.file.ext}`;
    const { error: uploadErr } = await admin.storage
      .from("avatars")
      .upload(path, photoCheck.file.buffer, {
        upsert: true,
        contentType: photoCheck.file.contentType
      });
    if (!uploadErr) {
      photo_url = admin.storage.from("avatars").getPublicUrl(path).data.publicUrl;
    }
  }

  const { error: profileError } = await admin.from("profiles").insert({
    id: created.user.id,
    full_name,
    username,
    nis,
    role: roleRaw,
    photo_url,
    status: "aktif"
  });

  if (profileError) {
    await admin.auth.admin.deleteUser(created.user.id);
    redirect("/member?error=gagal_simpan_profil");
  }

  await logAudit(actor.id, "tambah_member", { username, nis, role: roleRaw });
  revalidatePath("/member");
}

export async function updateMemberAction(formData: FormData) {
  const actor = await getCurrentProfile();
  requireRole(actor, ["admin"]);

  const id = sanitizeText(formData.get("id"), 64);
  const full_name = sanitizeText(formData.get("full_name"), 120);
  const photo = formData.get("photo") as File | null;

  if (!isValidUuid(id) || !full_name) {
    redirect("/member?error=data_tidak_valid");
  }

  const photoResult = await uploadPhotoIfAny(photo, id);
  if (!photoResult.ok) {
    redirect(`/member?error=${photoResult.error}`);
  }

  const updates: { full_name: string; photo_url?: string } = { full_name };
  if (photoResult.url) updates.photo_url = photoResult.url;

  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update(updates).eq("id", id);
  if (error) {
    redirect("/member?error=gagal_update_member");
  }

  await logAudit(actor.id, "edit_member", { id, updated_photo: Boolean(photoResult.url) });
  revalidatePath("/member");
}

export async function toggleStatusMemberAction(formData: FormData) {
  const actor = await getCurrentProfile();
  requireRole(actor, ["admin"]);

  const id = sanitizeText(formData.get("id"), 64);
  const statusBaru = sanitizeText(formData.get("status_baru"), 20);

  if (!isValidUuid(id) || !assertOneOf(statusBaru, ALLOWED_STATUSES)) {
    redirect("/member?error=data_tidak_valid");
  }
  if (id === actor.id && statusBaru === "nonaktif") {
    redirect("/member?error=tidak_bisa_nonaktifkan_diri");
  }

  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ status: statusBaru }).eq("id", id);
  if (error) {
    redirect("/member?error=gagal_update_member");
  }

  await logAudit(actor.id, statusBaru === "nonaktif" ? "nonaktifkan_member" : "aktifkan_member", { id });
  revalidatePath("/member");
}

export async function softDeleteMemberAction(formData: FormData) {
  const actor = await getCurrentProfile();
  requireRole(actor, ["admin"]);

  const id = sanitizeText(formData.get("id"), 64);
  if (!isValidUuid(id)) {
    redirect("/member?error=data_tidak_valid");
  }
  if (id === actor.id) {
    redirect("/member?error=tidak_bisa_hapus_diri");
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ deleted_at: new Date().toISOString(), status: "nonaktif" })
    .eq("id", id);

  if (error) {
    redirect("/member?error=gagal_hapus_member");
  }

  await logAudit(actor.id, "hapus_member", { id });
  revalidatePath("/member");
  revalidatePath("/trash");
}

export async function resetPasswordAction(formData: FormData) {
  const actor = await getCurrentProfile();
  requireRole(actor, ["admin"]);

  const id = sanitizeText(formData.get("id"), 64);
  const password_baru = String(formData.get("password_baru") || "");

  if (!isValidUuid(id)) {
    redirect("/member?error=data_tidak_valid");
  }
  if (password_baru.length < 6 || password_baru.length > 200) {
    redirect("/member?error=password_terlalu_pendek");
  }

  const admin = createAdminClient();
  const { error } = await admin.auth.admin.updateUserById(id, { password: password_baru });
  if (error) {
    redirect("/member?error=gagal_reset_password");
  }

  await logAudit(actor.id, "reset_password", { id });
  revalidatePath("/member");
}
