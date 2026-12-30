import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/auth";
import { uploadOwnPhotoAction, changeOwnPasswordAction, markPesanDibacaAction } from "./actions";
import { formatTanggal } from "@/lib/utils";
import Image from "next/image";

const PESAN_ERROR: Record<string, string> = {
  tipe_file_tidak_diizinkan: "Format foto tidak diizinkan (hanya JPG, PNG, WebP, atau GIF).",
  file_terlalu_besar: "Ukuran foto maksimal 2 MB.",
  gagal_upload_foto: "Gagal memperbarui foto profil.",
  password_terlalu_pendek: "Password minimal 6 karakter.",
  gagal_ganti_password: "Gagal mengganti password."
};

export default async function ProfilPage({ searchParams }: { searchParams: { error?: string } }) {
  const profile = await getCurrentProfile();
  const supabase = await createClient();

  const { data: pesanMasuk } = await supabase
    .from("messages").select("*, pengirim:dari(full_name, role)").eq("ke", profile.id)
    .order("created_at", { ascending: false });

  const pesanError = searchParams.error ? PESAN_ERROR[searchParams.error] || "Terjadi kesalahan." : null;

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-extrabold font-display text-[var(--text)]">Profil Saya</h1>
        <p className="text-xs text-[var(--text-muted)] mt-0.5">Kelola foto profil, kata sandi, dan pesan masuk pribadi</p>
      </div>

      {pesanError && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
          {pesanError}
        </p>
      )}

      <div className="card p-5 flex items-center gap-5 flex-wrap">
        <div className="h-20 w-20 rounded-full bg-jungle-100 dark:bg-jungle-700 overflow-hidden flex items-center justify-center text-2xl font-bold text-jungle-700 dark:text-jungle-100">
          {profile.photo_url ? (
            <Image src={profile.photo_url} alt={profile.full_name} width={80} height={80} className="object-cover h-20 w-20" />
          ) : (profile.full_name?.[0] || "?")}
        </div>
        <div className="flex-1">
          <p className="font-bold text-lg">{profile.full_name}</p>
          <p className="text-sm text-bark-500 dark:text-ember-300">@{profile.username} &middot; NIS {profile.nis}</p>
          <p className="text-xs mt-1 capitalize">
            Role: <span className="badge-lunas">{profile.role === "admin" ? "Administrator" : profile.role}</span>
          </p>
        </div>
        <form action={uploadOwnPhotoAction} encType="multipart/form-data" className="flex gap-2 items-center">
          <input type="file" name="photo" accept="image/jpeg,image/png,image/webp,image/gif" className="input-field text-xs" />
          <button className="btn-outline text-xs py-2">Ganti Foto</button>
        </form>
      </div>

      <div className="card p-5">
        <p className="font-semibold mb-3">🔒 Ganti Password</p>
        <form action={changeOwnPasswordAction} className="flex gap-2 flex-wrap">
          <input name="password_baru" type="password" placeholder="Password baru (min. 6 karakter)" className="input-field max-w-xs" required minLength={6} />
          <button className="btn-primary">Simpan</button>
        </form>
      </div>

      <div className="card p-5">
        <p className="font-semibold mb-3">📨 Pesan Masuk dari Admin/Bendahara</p>
        <div className="space-y-3">
          {(pesanMasuk || []).length === 0 && <p className="text-sm text-bark-500">Belum ada pesan.</p>}
          {(pesanMasuk || []).map((p: any) => (
            <div key={p.id} className={`rounded-xl p-3 border ${p.dibaca ? "border-jungle-100 dark:border-jungle-800" : "border-ember-400 bg-ember-300/20 dark:bg-bark-700/30"}`}>
              <p className="text-sm">{p.isi}</p>
              <div className="flex items-center justify-between mt-1">
                <p className="text-xs text-bark-500 dark:text-ember-300">
                  Dari {p.pengirim?.full_name} ({p.pengirim?.role}) &middot; {formatTanggal(p.created_at)}
                </p>
                {!p.dibaca && (
                  <form action={markPesanDibacaAction}>
                    <input type="hidden" name="id" value={p.id} />
                    <button className="text-xs underline text-jungle-600 dark:text-jungle-300">Tandai dibaca</button>
                  </form>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
