import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/auth";
import { buatPengumumanAction } from "./actions";
import { markPesanDibacaAction } from "@/app/(dashboard)/profil/actions";
import PesanComposer, { type RecipientOption } from "@/components/PesanComposer";
import { BellIcon, CheckIcon, MailIcon } from "@/components/Icons";
import { formatTanggal } from "@/lib/utils";

const PESAN_ERROR: Record<string, string> = {
  data_tidak_valid: "Pilih minimal satu penerima dan pastikan isi pesan tidak kosong.",
  gagal_kirim: "Gagal mengirim pesan pribadi.",
  gagal_publikasi: "Gagal mempublikasikan pengumuman."
};

export default async function PesanPage({ searchParams }: { searchParams: { error?: string } }) {
  const profile = await getCurrentProfile();
  const supabase = await createClient();
  const bisaKirim = profile.role === "admin" || profile.role === "bendahara";
  const tahunIni = new Date().getFullYear();
  const bulanIni = new Date().getMonth() + 1;

  const { data: pesanMasuk } = await supabase
    .from("messages")
    .select("*, pengirim:dari(full_name, role)")
    .eq("ke", profile.id)
    .order("created_at", { ascending: false })
    .limit(50);

  let recipientOptions: RecipientOption[] = [];
  let pesanTerkirim: any[] = [];

  if (bisaKirim) {
    const [{ data: members }, { data: sent }, { data: paidThisMonth }] = await Promise.all([
      supabase
        .from("profiles")
        .select("id, full_name, role, nis")
        .eq("status", "aktif")
        .is("deleted_at", null)
        .neq("id", profile.id)
        .order("full_name"),
      supabase
        .from("messages")
        .select("*, penerima:ke(full_name)")
        .eq("dari", profile.id)
        .order("created_at", { ascending: false })
        .limit(20),
      supabase
        .from("iuran_payments")
        .select("profile_id")
        .eq("tahun", tahunIni)
        .eq("bulan", bulanIni)
        .eq("status", "lunas")
    ]);

    const paidSet = new Set((paidThisMonth || []).map((p: any) => p.profile_id));
    recipientOptions = (members || []).map((m: any) => ({
      id: m.id,
      full_name: m.full_name,
      role: m.role,
      nis: m.nis,
      hasTunggakan: !paidSet.has(m.id)
    }));
    pesanTerkirim = sent || [];
  }

  const unreadCount = (pesanMasuk || []).filter((p: any) => !p.dibaca).length;
  const pesanError = searchParams.error ? PESAN_ERROR[searchParams.error] || "Terjadi kesalahan." : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold font-display text-[var(--text)]">
          {bisaKirim ? "Pesan & Notifikasi" : "Kotak Masuk"}
        </h1>
        <p className="text-xs text-[var(--text-muted)] mt-0.5">
          {bisaKirim
            ? "Kirim tagihan/pesan ke satu atau banyak siswa sekaligus, buat pengumuman, dan pantau pesan masuk"
            : "Baca pesan dan pengingat terbaru dari Bendahara atau Administrator kelas"}
        </p>
      </div>

      {pesanError && (
        <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-sm px-4 py-3">
          {pesanError}
        </div>
      )}

      {/* Composer (Admin & Bendahara Only) */}
      {bisaKirim && (
        <div className="grid lg:grid-cols-3 gap-5">
          <div className="card p-5 lg:col-span-2 space-y-4">
            <div className="flex items-center gap-2">
              <span className="h-8 w-8 rounded-xl bg-jungle-100 dark:bg-jungle-800/80 text-jungle-700 dark:text-jungle-200 flex items-center justify-center">
                <MailIcon className="w-4 h-4" />
              </span>
              <div>
                <h2 className="font-bold font-display text-base">Kirim Pesan Pribadi / Massal</h2>
                <p className="text-[11px] text-[var(--text-muted)]">Pilih satu atau beberapa penerima spesifik</p>
              </div>
            </div>
            <PesanComposer members={recipientOptions} />
          </div>

          <div className="card p-5 space-y-4">
            <div className="flex items-center gap-2">
              <span className="h-8 w-8 rounded-xl bg-ember-100 dark:bg-ember-600/20 text-amber-700 dark:text-ember-300 flex items-center justify-center">
                <BellIcon className="w-4 h-4" />
              </span>
              <div>
                <h2 className="font-bold font-display text-base">Buat Pengumuman</h2>
                <p className="text-[11px] text-[var(--text-muted)]">Tampil di dashboard semua siswa</p>
              </div>
            </div>

            <form action={buatPengumumanAction} className="space-y-3">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1 block">Judul</label>
                <input name="judul" placeholder="cth: Batas Akhir Iuran Desember" maxLength={160} className="input-field" required />
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1 block">Isi Pengumuman</label>
                <textarea name="isi" placeholder="Tulis pengumuman untuk kelas…" maxLength={4000} className="input-field" rows={5} required />
              </div>
              <button type="submit" className="btn-accent w-full">
                Publikasikan
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Kotak Masuk (Inbox) for ALL Users */}
      <div className="card p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="font-bold font-display text-base">Kotak Masuk Saya</h2>
            {unreadCount > 0 && (
              <span className="rounded-full bg-rose-500 text-white px-2 py-0.5 text-[10px] font-bold">
                {unreadCount} baru
              </span>
            )}
          </div>
        </div>

        <div className="space-y-3">
          {(pesanMasuk || []).length === 0 ? (
            <div className="rounded-2xl bg-[var(--surface-muted)] p-8 text-center">
              <p className="text-2xl mb-1">📭</p>
              <p className="text-sm font-semibold">Kotak masuk masih kosong</p>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Pesan dari Bendahara atau Administrator akan muncul di sini.
              </p>
            </div>
          ) : (
            (pesanMasuk || []).map((p: any) => (
              <div
                key={p.id}
                className={`rounded-2xl p-4 border transition ${
                  p.dibaca
                    ? "border-[var(--border)] bg-[var(--surface-muted)]/40"
                    : "border-ember-400 bg-ember-50 dark:bg-ember-600/10 shadow-soft"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1.5 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-[var(--text)]">
                        {p.pengirim?.full_name || "Pengurus Kelas"}
                      </span>
                      <span className="rounded-full bg-jungle-100 dark:bg-jungle-800 px-2 py-0.5 text-[10px] font-semibold text-jungle-700 dark:text-jungle-200 capitalize">
                        {p.pengirim?.role || "staff"}
                      </span>
                      {!p.dibaca && (
                        <span className="rounded-full bg-ember-500 text-bark-800 px-2 py-0.5 text-[10px] font-bold">
                          Baru
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-[var(--text)] leading-relaxed">{p.isi}</p>
                    <p className="text-[11px] text-[var(--text-muted)]">{formatTanggal(p.created_at)}</p>
                  </div>

                  {!p.dibaca && (
                    <form action={markPesanDibacaAction}>
                      <input type="hidden" name="id" value={p.id} />
                      <button
                        type="submit"
                        className="btn-outline text-xs py-1.5 px-3 shrink-0"
                      >
                        <CheckIcon className="w-3.5 h-3.5" />
                        Tandai Dibaca
                      </button>
                    </form>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Sent History (Admin & Bendahara Only) */}
      {bisaKirim && (
        <div className="card p-5 space-y-3">
          <h2 className="font-bold font-display text-base">Riwayat Pesan Terkirim</h2>
          <div className="divide-y divide-[var(--border)]">
            {pesanTerkirim.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] py-3">Belum ada pesan terkirim.</p>
            ) : (
              pesanTerkirim.map((p: any) => (
                <div key={p.id} className="py-3 flex items-start justify-between gap-3 text-sm">
                  <div className="min-w-0">
                    <p>
                      Ke <strong className="font-semibold">{p.penerima?.full_name || "Member"}</strong>:{" "}
                      <span className="text-[var(--text-muted)]">{p.isi}</span>
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                      {formatTanggal(p.created_at)}
                    </p>
                  </div>
                  <span className={p.dibaca ? "badge-lunas shrink-0" : "badge-pending shrink-0"}>
                    {p.dibaca ? "Dibaca" : "Belum dibaca"}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
