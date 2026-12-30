import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/auth";
import TransactionsClient, { type UnifiedTransaction } from "@/components/TransactionsClient";
import type { FundAccount } from "@/lib/types";

const PESAN_ERROR: Record<string, string> = {
  data_tidak_valid: "Data transaksi tidak valid. Pastikan nominal lebih dari 0 dan tanggal benar.",
  tipe_file_tidak_diizinkan: "Format bukti tidak diizinkan (hanya JPG, PNG, WebP, GIF, atau PDF).",
  file_terlalu_besar: "Ukuran bukti maksimal 5 MB.",
  gagal_upload_bukti: "Gagal mengunggah bukti struk.",
  gagal_simpan: "Gagal menyimpan transaksi."
};

export default async function TransaksiPage({
  searchParams
}: {
  searchParams: { tag?: string; error?: string };
}) {
  const profile = await getCurrentProfile();
  const supabase = await createClient();

  const [{ data: incomeRows }, { data: expenseRows }, accountsRes] = await Promise.all([
    supabase
      .from("income")
      .select("*")
      .is("deleted_at", null)
      .order("tanggal", { ascending: false })
      .limit(200),
    supabase
      .from("expenses")
      .select("*")
      .is("deleted_at", null)
      .order("tanggal", { ascending: false })
      .limit(200),
    supabase.from("accounts").select("*").order("created_at", { ascending: true })
  ]);

  const accounts: FundAccount[] = accountsRes.error ? [] : ((accountsRes.data as FundAccount[]) || []);
  const accountMap = new Map(accounts.map((a) => [a.id, a.nama]));

  const unified: UnifiedTransaction[] = [
    ...(incomeRows || []).map((r: any) => ({
      id: r.id,
      kind: "income" as const,
      title: r.sumber,
      ocrText: null,
      kategori: r.kategori || "Iuran Kas",
      nominal: Number(r.nominal),
      tanggal: r.tanggal,
      accountName: (r.account_id && accountMap.get(r.account_id)) || "Kas Utama",
      buktiUrl: null,
      status: "approved" as const
    })),
    ...(expenseRows || []).map((r: any) => ({
      id: r.id,
      kind: "expense" as const,
      title: r.deskripsi,
      ocrText: r.ocr_text || null,
      kategori: r.kategori || "Lainnya",
      nominal: Number(r.nominal),
      tanggal: r.tanggal,
      accountName: (r.account_id && accountMap.get(r.account_id)) || "Kas Utama",
      buktiUrl: r.bukti_url || null,
      status: (r.status || "approved") as "approved" | "pending" | "ditolak"
    }))
  ].sort((a, b) => (a.tanggal < b.tanggal ? 1 : a.tanggal > b.tanggal ? -1 : 0));

  const initialTags = searchParams.tag
    ? searchParams.tag.split(",").map((s) => s.trim()).filter(Boolean)
    : [];
  const bisaEdit = profile.role === "admin" || profile.role === "bendahara";
  const pesanError = searchParams.error ? PESAN_ERROR[searchParams.error] || "Terjadi kesalahan." : null;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold font-display text-[var(--text)]">
          Riwayat Transaksi & Bukti Struk
        </h1>
        <p className="text-xs text-[var(--text-muted)] mt-0.5">
          Cari dan saring catatan arus kas masuk/keluar beserta foto bukti nota asli
        </p>
      </div>

      {pesanError && (
        <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-sm px-4 py-3">
          {pesanError}
        </div>
      )}

      <TransactionsClient
        items={unified}
        accounts={accounts}
        bisaEdit={bisaEdit}
        initialTags={initialTags}
      />
    </div>
  );
}
