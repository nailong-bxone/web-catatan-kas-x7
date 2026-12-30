"use client";
import { useMemo, useState } from "react";
import { kirimPesanAction } from "@/app/(dashboard)/pesan/actions";
import { CheckIcon, SearchIcon } from "./Icons";

export interface RecipientOption {
  id: string;
  full_name: string;
  role: string;
  nis: string;
  hasTunggakan: boolean;
}

export default function PesanComposer({ members }: { members: RecipientOption[] }) {
  const [selected, setSelected] = useState<string[]>([]);
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return members;
    return members.filter(
      (m) =>
        m.full_name.toLowerCase().includes(q) ||
        m.nis.toLowerCase().includes(q) ||
        m.role.toLowerCase().includes(q)
    );
  }, [members, search]);

  const tunggakanIds = useMemo(
    () => members.filter((m) => m.hasTunggakan).map((m) => m.id),
    [members]
  );

  function toggle(id: string) {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  return (
    <form action={kirimPesanAction} className="space-y-4">
      <div>
        <div className="flex items-center justify-between flex-wrap gap-2 mb-2">
          <label className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Pilih Penerima ({selected.length} dipilih)
          </label>
          <div className="flex flex-wrap gap-1.5">
            {tunggakanIds.length > 0 && (
              <button
                type="button"
                onClick={() => setSelected(tunggakanIds)}
                className="rounded-full bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300 px-2.5 py-1 text-[11px] font-semibold hover:opacity-80 transition"
              >
                Pilih yang Menunggak ({tunggakanIds.length})
              </button>
            )}
            <button
              type="button"
              onClick={() => setSelected(members.map((m) => m.id))}
              className="rounded-full bg-jungle-100 dark:bg-jungle-800 text-jungle-700 dark:text-jungle-200 px-2.5 py-1 text-[11px] font-semibold hover:opacity-80 transition"
            >
              Pilih Semua
            </button>
            {selected.length > 0 && (
              <button
                type="button"
                onClick={() => setSelected([])}
                className="rounded-full bg-rose-100 dark:bg-rose-900/40 text-rose-700 dark:text-rose-300 px-2.5 py-1 text-[11px] font-semibold hover:opacity-80 transition"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Hidden inputs submitted with form */}
        {selected.map((id) => (
          <input key={id} type="hidden" name="ke" value={id} />
        ))}

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] overflow-hidden">
          <div className="relative border-b border-[var(--border)]">
            <SearchIcon className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama atau NIS penerima…"
              className="w-full bg-transparent pl-9 pr-3 py-2 text-xs outline-none text-[var(--text)]"
            />
          </div>
          <div className="max-h-48 overflow-y-auto divide-y divide-[var(--border)]">
            {filtered.length === 0 ? (
              <p className="p-3 text-xs text-center text-[var(--text-muted)]">Tidak ada member cocok.</p>
            ) : (
              filtered.map((m) => {
                const isChecked = selected.includes(m.id);
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => toggle(m.id)}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-left text-xs transition ${
                      isChecked
                        ? "bg-jungle-50 dark:bg-jungle-800/60"
                        : "hover:bg-[var(--surface)]"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`h-4 w-4 rounded flex items-center justify-center shrink-0 border transition ${
                          isChecked
                            ? "bg-jungle-600 border-jungle-600 text-white"
                            : "border-[var(--border)] bg-[var(--surface)]"
                        }`}
                      >
                        {isChecked && <CheckIcon className="w-3 h-3" />}
                      </span>
                      <span className="font-semibold truncate">{m.full_name}</span>
                      <span className="text-[10px] text-[var(--text-muted)] capitalize">({m.role})</span>
                    </div>
                    {m.hasTunggakan && (
                      <span className="shrink-0 rounded-full bg-rose-100 dark:bg-rose-900/50 text-rose-700 dark:text-rose-300 px-2 py-0.5 text-[10px] font-bold">
                        Menunggak
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>

      <div>
        <label className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1.5 block">
          Isi Pesan
        </label>
        <textarea
          name="isi"
          placeholder="cth: Halo, mengingatkan iuran kas bulan ini belum tercatat lunas. Terima kasih!"
          maxLength={2000}
          className="input-field"
          rows={3}
          required
        />
      </div>

      <button type="submit" disabled={selected.length === 0} className="btn-primary w-full sm:w-auto">
        Kirim Pesan ({selected.length} penerima)
      </button>
    </form>
  );
}
