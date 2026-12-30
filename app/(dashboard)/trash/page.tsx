import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile, requireRole } from "@/lib/auth";
import { restoreAction } from "./actions";
import { formatRupiah } from "@/lib/utils";

const PESAN_ERROR: Record<string, string> = {
  data_tidak_valid: "Permintaan pemulihan data tidak valid.",
  gagal_pulihkan: "Gagal memulihkan data."
};

export default async function TrashPage({ searchParams }: { searchParams: { error?: string } }) {
  const profile = await getCurrentProfile();
  requireRole(profile, ["admin"]);

  const supabase = await createClient();
  const [{ data: members }, { data: income }, { data: expenses }] = await Promise.all([
    supabase.from("profiles").select("*").not("deleted_at", "is", null),
    supabase.from("income").select("*").not("deleted_at", "is", null),
    supabase.from("expenses").select("*").not("deleted_at", "is", null)
  ]);

  const pesanError = searchParams.error ? PESAN_ERROR[searchParams.error] || "Terjadi kesalahan." : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold font-display text-[var(--text)]">Trash (Soft Delete)</h1>
        <p className="text-xs text-[var(--text-muted)] mt-0.5">
          Data di sini belum dihapus permanen. Administrator bisa memulihkannya kapan saja.
        </p>
      </div>
      {pesanError && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
          {pesanError}
        </p>
      )}
      <p className="text-sm text-bark-500 dark:text-ember-300">
        Data di sini belum dihapus permanen. Admin bisa memulihkannya kapan saja.
      </p>

      <Section title="Member Terhapus">
        {(members || []).map((m) => (
          <Row key={m.id} label={`${m.full_name} (@${m.username})`} tabel="profiles" id={m.id} />
        ))}
        {(members || []).length === 0 && <Empty />}
      </Section>

      <Section title="Pemasukan Terhapus">
        {(income || []).map((i) => (
          <Row key={i.id} label={`${i.sumber} — ${formatRupiah(i.nominal)}`} tabel="income" id={i.id} />
        ))}
        {(income || []).length === 0 && <Empty />}
      </Section>

      <Section title="Pengeluaran Terhapus">
        {(expenses || []).map((e) => (
          <Row key={e.id} label={`${e.deskripsi} — ${formatRupiah(e.nominal)}`} tabel="expenses" id={e.id} />
        ))}
        {(expenses || []).length === 0 && <Empty />}
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="card p-4">
      <p className="font-semibold mb-3 text-jungle-800 dark:text-jungle-100">{title}</p>
      <div className="space-y-2">{children}</div>
    </div>
  );
}

function Empty() {
  return <p className="text-sm text-bark-500">Tidak ada data.</p>;
}

function Row({ label, tabel, id }: { label: string; tabel: string; id: string }) {
  return (
    <div className="flex items-center justify-between text-sm border-b border-jungle-100 dark:border-jungle-800 pb-2">
      <span>{label}</span>
      <form action={restoreAction}>
        <input type="hidden" name="tabel" value={tabel} />
        <input type="hidden" name="id" value={id} />
        <button className="btn-outline text-xs py-1.5">↩️ Pulihkan</button>
      </form>
    </div>
  );
}
