"use server";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile, requireRole, logAudit } from "@/lib/auth";
import {
  ALLOWED_TRASH_TABLES,
  assertOneOf,
  isValidUuid,
  sanitizeText
} from "@/lib/validation";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function restoreAction(formData: FormData) {
  const actor = await getCurrentProfile();
  requireRole(actor, ["admin"]);

  const tabel = sanitizeText(formData.get("tabel"), 20);
  const id = sanitizeText(formData.get("id"), 64);

  if (!assertOneOf(tabel, ALLOWED_TRASH_TABLES) || !isValidUuid(id)) {
    redirect("/trash?error=data_tidak_valid");
  }

  const supabase = await createClient();
  const { error } = await supabase.from(tabel).update({ deleted_at: null }).eq("id", id);
  if (error) {
    redirect("/trash?error=gagal_pulihkan");
  }

  await logAudit(actor.id, "restore_data", { tabel, id });
  revalidatePath("/trash");
  revalidatePath(`/${tabel === "profiles" ? "member" : tabel === "income" ? "pemasukan" : "pengeluaran"}`);
}
