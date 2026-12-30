import { loginAction } from "./actions";

const PESAN_ERROR: Record<string, string> = {
  form_kosong: "Username dan password wajib diisi.",
  kredensial_salah: "Username atau password salah.",
  akun_nonaktif: "Akun Anda telah dinonaktifkan oleh Administrator. Hubungi Bendahara/Admin kelas.",
  akun_tidak_ditemukan: "Akun tidak ditemukan. Hubungi Administrator."
};

export default function LoginPage({ searchParams }: { searchParams: { error?: string } }) {
  const pesan = searchParams.error ? PESAN_ERROR[searchParams.error] : null;

  return (
    <main className="min-h-screen flex items-center justify-center relative overflow-hidden bg-gradient-to-br from-jungle-900 via-jungle-800 to-bark-800 px-4 py-10">
      <div className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-jungle-400/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-28 -right-24 h-80 w-80 rounded-full bg-ember-400/20 blur-3xl" />

      <div className="relative w-full max-w-md card-elevated p-8 sm:p-9 bg-[var(--surface)]/95 backdrop-blur">
        <div className="flex flex-col items-center text-center mb-7">
          <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-jungle-600 to-jungle-800 flex items-center justify-center text-ember-400 text-2xl font-black font-display shadow-card">
            KK
          </div>
          <h1 className="mt-4 text-2xl font-extrabold font-display text-[var(--text)] tracking-tight">
            KAS KITA X-7
          </h1>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            Kepercayaan Anda Adalah Prioritas Kami
          </p>
        </div>

        {pesan && (
          <div className="mb-5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-sm px-4 py-3">
            {pesan}
          </div>
        )}

        <form action={loginAction} className="space-y-4">
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1.5 block">
              Username / NIS
            </label>
            <input
              name="username"
              className="input-field"
              placeholder="cth: budi17"
              autoComplete="username"
              required
            />
          </div>
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1.5 block">
              Password
            </label>
            <input
              name="password"
              type="password"
              className="input-field"
              placeholder="••••••••"
              autoComplete="current-password"
              required
            />
          </div>
          <button type="submit" className="btn-primary w-full py-3 text-sm mt-2">
            Masuk ke Dashboard
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-[var(--border)] text-center">
          <p className="text-xs text-[var(--text-muted)]">
            Lupa password? Hubungi Bendahara atau Administrator kelas untuk reset manual.
          </p>
        </div>
      </div>
    </main>
  );
}
