import ThemeToggle from "./ThemeToggle";
import { logoutAction } from "@/app/login/actions";
import type { Profile } from "@/lib/types";

export default function Topbar({ profile }: { profile: Profile }) {
  return (
    <header className="sticky top-0 z-10 flex items-center justify-between border-b border-jungle-100 dark:border-jungle-800 bg-white/90 dark:bg-jungle-900/90 backdrop-blur px-4 md:px-6 py-3">
      <div>
        <p className="text-sm text-bark-500 dark:text-ember-300">Selamat datang,</p>
        <p className="font-semibold text-jungle-800 dark:text-jungle-100">
          {profile.full_name}
          {profile.role === "admin" && (
            <span className="ml-2 badge-lunas align-middle">Administrator</span>
          )}
          {profile.role === "bendahara" && (
            <span className="ml-2 badge-pending align-middle">Bendahara</span>
          )}
        </p>
      </div>
      <div className="flex items-center gap-3">
        <ThemeToggle />
        <form action={logoutAction}>
          <button className="btn-outline text-sm py-2">Keluar</button>
        </form>
      </div>
    </header>
  );
}
