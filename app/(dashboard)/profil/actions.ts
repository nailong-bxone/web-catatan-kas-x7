"use server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentProfile, logAudit } from "@/lib/auth";
import { isValidUuid, sanitizeText, validateUploadedFile } from "@/lib/validation";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function uploadOwnPhotoAction(formData: FormData) {
  const actor = await getCurrentProfile();
  const photo = formData.get("photo") as File | null;

  const validated = await validateUploadedFile(photo, { allowPdf: false });
  if (!validated.ok) {
    redirect(`/profil?error=${validated.error}`);
  }
  if (!validated.file) return;

  const admin = createAdminClient();
  const path = `${actor.id}/${Date.now()}.${validated.file.ext}`;
  const { error } = await admin.storage.from("avatars").upload(path, validated.file.buffer, {
    upsert: true,
    contentType: validated.file.contentType
  });
  if (error) {
    redirect("/profil?error=gagal_upload_foto");
  }

  const { data } = admin.storage.from("avatars").getPublicUrl(path);
  const supabase = await createClient();
  const { error: updateErr } = await supabase
    .from("profiles")
    .update({ photo_url: data.publicUrl })
    .eq("id", actor.id);

  if (updateErr) {
    redirect("/profil?error=gagal_upload_foto");
  }

  revalidatePath("/profil");
}

export async function changeOwnPasswordAction(formData: FormData) {
  const actor = await getCurrentProfile();
  const password_baru = String(formData.get("password_baru") || "");
  if (password_baru.length < 6 || password_baru.length > 200) {
    redirect("/profil?error=password_terlalu_pendek");
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: password_baru });
  if (error) redirect("/profil?error=gagal_ganti_password");

  await logAudit(actor.id, "ganti_password_sendiri", {});
  revalidatePath("/profil");
}

export async function markPesanDibacaAction(formData: FormData) {
  const actor = await getCurrentProfile();
  const id = sanitizeText(formData.get("id"), 64);
  if (!isValidUuid(id)) return;

  const supabase = await createClient();
  await supabase.from("messages").update({ dibaca: true }).eq("id", id).eq("ke", actor.id);
  revalidatePath("/profil");
  revalidatePath("/pesan");
  revalidatePath("/", "layout");
}
