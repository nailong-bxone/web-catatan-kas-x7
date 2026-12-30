"use client";
import { useEffect, useState } from "react";
import { MoonIcon, SunIcon } from "./Icons";

export default function ThemeToggle() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  function toggle() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("kaskitax7-theme", next ? "dark" : "light");
  }

  return (
    <button
      onClick={toggle}
      type="button"
      className="h-9 w-9 flex items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:bg-jungle-50 dark:hover:bg-jungle-800/60 transition"
      title="Ganti mode gelap/terang"
      aria-label="Ganti tema"
    >
      {dark ? <SunIcon className="w-4 h-4 text-ember-400" /> : <MoonIcon className="w-4 h-4 text-jungle-700" />}
    </button>
  );
}
