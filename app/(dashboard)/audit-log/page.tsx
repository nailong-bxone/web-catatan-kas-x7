import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile, requireRole } from "@/lib/auth";
import { formatTanggal } from "@/lib/utils";

export default async function AuditLogPage() {
  const profile = await getCurrentProfile();
  requireRole(profile, ["admin", "bendahara"]);

  const supabase = await createClient();
  const { data: logs } = await supabase
    .from("audit_log").select("*, pelaku:actor_id(full_name, role)")
    .order("created_at", { ascending: false }).limit(200);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold font-display text-[var(--text)]">Audit Log</h1>
        <p className="text-xs text-[var(--text-muted)] mt-0.5">Riwayat lengkap aktivitas penting oleh pengurus kelas</p>
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left bg-[var(--surface-muted)] text-[var(--text-muted)] text-xs uppercase tracking-wider">
              <th className="p-3 font-bold">Waktu</th>
              <th className="p-3 font-bold">Pelaku</th>
              <th className="p-3 font-bold">Aksi</th>
              <th className="p-3 font-bold">Detail</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {(logs || []).map((l: any) => (
              <tr key={l.id} className="hover:bg-jungle-50/40 dark:hover:bg-jungle-800/25">
                <td className="p-3 whitespace-nowrap text-xs">{formatTanggal(l.created_at)}</td>
                <td className="p-3">{l.pelaku?.full_name} <span className="text-xs text-[var(--text-muted)]">({l.pelaku?.role})</span></td>
                <td className="p-3 font-semibold text-xs">{l.aksi}</td>
                <td className="p-3 text-xs text-[var(--text-muted)] max-w-xs truncate">{JSON.stringify(l.detail)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
