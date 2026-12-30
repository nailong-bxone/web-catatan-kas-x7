import Link from "next/link";
import type { Role } from "@/lib/types";

const MENU_DASAR = [
  { href: "/dashboard", label: "Dashboard", icon: "🏠" },
  { href: "/member", label: "Member", icon: "👥" },
  { href: "/iuran", label: "Iuran", icon: "🧾" },
  { href: "/pemasukan", label: "Pemasukan", icon: "📥" },
  { href: "/pengeluaran", label: "Pengeluaran", icon: "📤" },
  { href: "/profil", label: "Profil", icon: "⚙️" }
];

export default function Sidebar({ role }: { role: Role }) {
  const menu = [...MENU_DASAR];
  if (role === "admin") {
    menu.splice(5, 0, { href: "/pesan", label: "Kirim Pesan", icon: "✉️" });
    menu.splice(6, 0, { href: "/audit-log", label: "Audit Log", icon: "📜" });
    menu.splice(7, 0, { href: "/trash", label: "Trash", icon: "🗑️" });
  }
  if (role === "bendahara") {
    menu.splice(5, 0, { href: "/pesan", label: "Kirim Pesan", icon: "✉️" });
  }

  return (
    <aside className="hidden md:flex w-60 shrink-0 flex-col border-r border-jungle-100 dark:border-jungle-800 bg-white dark:bg-jungle-900 min-h-screen px-3 py-5">
      <div className="px-2 mb-6">
        <div className="flex items-center gap-2">
          <div className="h-9 w-9 rounded-xl bg-jungle-600 flex items-center justify-center text-ember-400 font-black font-display">KK</div>
          <div>
            <p className="font-bold font-display text-jungle-800 dark:text-jungle-100 leading-tight">KAS KITA X-7</p>
            <p className="text-[10px] text-bark-500 dark:text-ember-300">{role === "admin" ? "Administrator" : role === "bendahara" ? "Bendahara" : "Anggota"}</p>
          </div>
        </div>
      </div>
      <nav className="flex-1 space-y-1">
        {menu.map((m) => (
          <Link
            key={m.href}
            href={m.href}
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-jungle-800 dark:text-jungle-100 hover:bg-jungle-50 dark:hover:bg-jungle-800 transition"
          >
            <span>{m.icon}</span>
            <span>{m.label}</span>
          </Link>
        ))}
      </nav>
    </aside>
  );
}
