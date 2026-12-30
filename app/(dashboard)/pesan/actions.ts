"use server";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile, requireRole, logAudit } from "@/lib/auth";
import { isValidUuid, sanitizeText } from "@/lib/validation";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function kirimPesanAction(formData: FormData) {
  const actor = await getCurrentProfile();
  requireRole(actor, ["admin", "bendahara"]);

  const rawRecipients = formData.getAll("ke");
  const recipients = Array.from(
    new Set(
      rawRecipients
        .map((r) => sanitizeText(r, 64))
        .filter((id) => isValidUuid(id) && id !== actor.id)
    )
  ).slice(0, 100);

  const isi = sanitizeText(formData.get("isi"), 2000);
  if (recipients.length === 0 || !isi) {
    redirect("/pesan?error=data_tidak_valid");
  }

  const supabase = await createClient();
  const rows = recipients.map((ke) => ({ dari: actor.id, ke, isi }));
  const { error } = await supabase.from("messages").insert(rows);
  if (error) redirect("/pesan?error=gagal_kirim");

  await logAudit(actor.id, "kirim_pesan", { jumlah_penerima: recipients.length, ke: recipients });

  revalidatePath("/pesan");
  revalidatePath("/profil");
  revalidatePath("/", "layout");
}

export async function buatPengumumanAction(formData: FormData) {
  const actor = await getCurrentProfile();
  requireRole(actor, ["admin", "bendahara"]);

  const judul = sanitizeText(formData.get("judul"), 160);
  const isi = sanitizeText(formData.get("isi"), 4000);
  if (!judul || !isi) {
    redirect("/pesan?error=data_tidak_valid");
  }

  const supabase = await createClient();
  const { error } = await supabase.from("announcements").insert({ judul, isi, created_by: actor.id });
  if (error) redirect("/pesan?error=gagal_publikasi");

  await logAudit(actor.id, "buat_pengumuman", { judul });

  revalidatePath("/pesan");
  revalidatePath("/dashboard");
}
