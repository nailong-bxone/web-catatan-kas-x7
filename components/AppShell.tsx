"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import type { Profile, Role } from "@/lib/types";
import {
  HomeIcon,
  WalletIcon,
  ReceiptIcon,
  UsersIcon,
  MailIcon,
  ArrowDownLeftIcon,
  ArrowUpRightIcon,
  ScrollIcon,
  TrashIcon,
  SettingsIcon,
  MenuIcon,
  XIcon,
  LogoutIcon
} from "./Icons";
import ThemeToggle from "./ThemeToggle";
import { logoutAction } from "@/app/login/actions";

interface NavItem {
  href: string;
  label: string;
  icon: (props: { className?: string }) => JSX.Element;
  badge?: number;
  group: "main" | "manage" | "system";
}

function buildMenu(role: Role, unreadCount: number): NavItem[] {
  const items: NavItem[] = [
    { href: "/dashboard", label: "Dashboard", icon: HomeIcon, group: "main" },
    { href: "/iuran", label: "Dana & Iuran", icon: WalletIcon, group: "main" },
    { href: "/transaksi", label: "Riwayat Transaksi", icon: ReceiptIcon, group: "main" },
    { href: "/pesan", label: role === "anggota" ? "Kotak Masuk" : "Pesan & Notifikasi", icon: MailIcon, badge: unreadCount, group: "main" },
    { href: "/pemasukan", label: "Pemasukan", icon: ArrowDownLeftIcon, group: "manage" },
    { href: "/pengeluaran", label: "Pengeluaran", icon: ArrowUpRightIcon, group: "manage" },
    { href: "/profil", label: "Profil Saya", icon: SettingsIcon, group: "system" }
  ];

  if (role === "admin") {
    items.splice(6, 0, { href: "/member", label: "Manajemen Akun", icon: UsersIcon, group: "manage" });
  }
  if (role === "admin" || role === "bendahara") {
    items.push({ href: "/audit-log", label: "Audit Log", icon: ScrollIcon, group: "system" });
  }
  if (role === "admin") {
    items.push({ href: "/trash", label: "Trash", icon: TrashIcon, group: "system" });
  }
  return items;
}

function RoleBadge({ role }: { role: Role }) {
  if (role === "admin") {
    return (
      <span className="inline-flex items-center rounded-full bg-jungle-600/15 dark:bg-jungle-400/20 px-2 py-0.5 text-[10px] font-bold text-jungle-700 dark:text-jungle-200 uppercase tracking-wider">
        Administrator
      </span>
    );
  }
  if (role === "bendahara") {
    return (
      <span className="inline-flex items-center rounded-full bg-ember-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:text-ember-300 uppercase tracking-wider">
        Bendahara
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full bg-slate-200/70 dark:bg-slate-700/60 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
      Anggota
    </span>
  );
}

function NavList({
  items,
  pathname,
  onNavigate
}: {
  items: NavItem[];
  pathname: string;
  onNavigate?: () => void;
}) {
  const groups: { key: NavItem["group"]; label: string }[] = [
    { key: "main", label: "Menu Utama" },
    { key: "manage", label: "Pencatatan" },
    { key: "system", label: "Sistem" }
  ];

  return (
    <div className="space-y-5">
      {groups.map((g) => {
        const groupItems = items.filter((i) => i.group === g.key);
        if (groupItems.length === 0) return null;
        return (
          <div key={g.key}>
            <p className="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-widest text-[var(--text-muted)]">
              {g.label}
            </p>
            <nav className="space-y-0.5">
              {groupItems.map((m) => {
                const active = pathname === m.href || pathname.startsWith(`${m.href}/`);
                const Icon = m.icon;
                return (
                  <Link
                    key={m.href}
                    href={m.href}
                    onClick={onNavigate}
                    className={`flex items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                      active
                        ? "bg-jungle-600 text-white shadow-sm"
                        : "text-[var(--text)] hover:bg-jungle-50 dark:hover:bg-jungle-800/60"
                    }`}
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <Icon className={`w-[18px] h-[18px] shrink-0 ${active ? "text-ember-300" : "text-[var(--text-muted)]"}`} />
                      <span className="truncate">{m.label}</span>
                    </span>
                    {typeof m.badge === "number" && m.badge > 0 && (
                      <span
                        className={`inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[10px] font-bold ${
                          active ? "bg-ember-400 text-bark-800" : "bg-rose-500 text-white"
                        }`}
                      >
                        {m.badge > 99 ? "99+" : m.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>
        );
      })}
    </div>
  );
}

export default function AppShell({
  profile,
  unreadCount,
  children
}: {
  profile: Profile;
  unreadCount: number;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const menu = buildMenu(profile.role, unreadCount);

  const bottomItems = [
    { href: "/dashboard", label: "Dashboard", icon: HomeIcon },
    { href: "/iuran", label: "Iuran", icon: WalletIcon },
    { href: "/transaksi", label: "Transaksi", icon: ReceiptIcon },
    { href: "/pesan", label: "Pesan", icon: MailIcon, badge: unreadCount }
  ];

  return (
    <div className="flex min-h-screen bg-[var(--bg)]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-[var(--border)] bg-[var(--surface)] min-h-screen sticky top-0 h-screen px-4 py-5">
        <Link href="/dashboard" className="flex items-center gap-3 px-2 mb-7">
          <div className="h-10 w-10 rounded-2xl bg-gradient-to-br from-jungle-600 to-jungle-800 flex items-center justify-center text-ember-400 font-black font-display text-lg shadow-sm">
            KK
          </div>
          <div>
            <p className="font-extrabold font-display text-base text-[var(--text)] leading-none tracking-tight">
              KAS KITA X-7
            </p>
            <p className="text-[10px] text-[var(--text-muted)] mt-1">Transparan & Modern</p>
          </div>
        </Link>

        <div className="flex-1 overflow-y-auto pr-1">
          <NavList items={menu} pathname={pathname} />
        </div>

        <div className="pt-4 mt-4 border-t border-[var(--border)]">
          <div className="flex items-center gap-2.5 px-2 mb-3">
            <div className="h-9 w-9 rounded-full bg-jungle-100 dark:bg-jungle-800 flex items-center justify-center text-sm font-bold text-jungle-700 dark:text-jungle-200 shrink-0">
              {profile.full_name?.[0]?.toUpperCase() || "?"}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold truncate">{profile.full_name}</p>
              <div className="mt-0.5">
                <RoleBadge role={profile.role} />
              </div>
            </div>
          </div>
          <form action={logoutAction}>
            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2 rounded-xl border border-[var(--border)] px-3 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition"
            >
              <LogoutIcon className="w-4 h-4" />
              Keluar
            </button>
          </form>
        </div>
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 w-72 max-w-[82vw] bg-[var(--surface)] border-r border-[var(--border)] flex flex-col px-4 py-5 shadow-2xl">
            <div className="flex items-center justify-between px-1 mb-6">
              <Link href="/dashboard" onClick={() => setDrawerOpen(false)} className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-jungle-600 to-jungle-800 flex items-center justify-center text-ember-400 font-black font-display">
                  KK
                </div>
                <div>
                  <p className="font-extrabold font-display text-sm leading-none">KAS KITA X-7</p>
                  <p className="text-[10px] text-[var(--text-muted)] mt-0.5">Menu Navigasi</p>
                </div>
              </Link>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="h-8 w-8 rounded-lg flex items-center justify-center hover:bg-jungle-50 dark:hover:bg-jungle-800"
                aria-label="Tutup menu"
              >
                <XIcon className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <NavList items={menu} pathname={pathname} onNavigate={() => setDrawerOpen(false)} />
            </div>
            <form action={logoutAction} className="pt-4 mt-4 border-t border-[var(--border)]">
              <button
                type="submit"
                className="w-full flex items-center justify-center gap-2 rounded-xl border border-[var(--border)] px-3 py-2.5 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition"
              >
                <LogoutIcon className="w-4 h-4" />
                Keluar Akun
              </button>
            </form>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface)]/85 backdrop-blur-md px-4 md:px-6 py-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden h-9 w-9 rounded-xl border border-[var(--border)] flex items-center justify-center hover:bg-jungle-50 dark:hover:bg-jungle-800/60"
              aria-label="Buka menu"
            >
              <MenuIcon className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-[11px] text-[var(--text-muted)] leading-tight">Halo, selamat datang</p>
              <div className="flex items-center gap-2 mt-0.5">
                <p className="font-bold text-sm md:text-base truncate">{profile.full_name}</p>
                <span className="hidden sm:inline-flex">
                  <RoleBadge role={profile.role} />
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/pesan"
              className="relative h-9 w-9 flex items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:bg-jungle-50 dark:hover:bg-jungle-800/60 transition"
              aria-label="Kotak masuk pesan"
            >
              <MailIcon className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white ring-2 ring-[var(--surface)]">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </Link>
            <ThemeToggle />
            <form action={logoutAction} className="hidden sm:block lg:hidden">
              <button type="submit" className="btn-outline py-2 px-3 text-xs">
                Keluar
              </button>
            </form>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-6 pb-24 lg:pb-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-md px-2 py-1.5 flex items-center justify-around">
        {bottomItems.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`relative flex flex-col items-center gap-0.5 rounded-xl px-3 py-1.5 text-[10px] font-semibold transition ${
                active ? "text-jungle-700 dark:text-jungle-300" : "text-[var(--text-muted)]"
              }`}
            >
              <span
                className={`p-1 rounded-lg transition ${
                  active ? "bg-jungle-100 dark:bg-jungle-800/80" : ""
                }`}
              >
                <Icon className="w-[18px] h-[18px]" />
              </span>
              <span>{item.label}</span>
              {typeof item.badge === "number" && item.badge > 0 && (
                <span className="absolute top-0.5 right-2 h-4 min-w-[16px] flex items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white">
                  {item.badge > 9 ? "9+" : item.badge}
                </span>
              )}
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="flex flex-col items-center gap-0.5 rounded-xl px-3 py-1.5 text-[10px] font-semibold text-[var(--text-muted)]"
        >
          <span className="p-1">
            <MenuIcon className="w-[18px] h-[18px]" />
          </span>
          <span>Menu</span>
        </button>
      </nav>
    </div>
  );
}
