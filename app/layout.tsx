import type { Metadata, Viewport } from "next";
import { Baloo_2, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const sans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap"
});

const display = Baloo_2({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-display",
  display: "swap"
});

export const metadata: Metadata = {
  title: "KAS KITA X-7 — Manajemen Kas Kelas Modern",
  description: "Kepercayaan Anda Adalah Prioritas Kami",
  manifest: "/manifest.json"
};

export const viewport: Viewport = {
  themeColor: "#2d5a27"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${sans.variable} ${display.variable}`} suppressHydrationWarning>
      <head>
        <script
          // set tema dark/light sebelum render agar tidak flicker
          dangerouslySetInnerHTML={{
            __html: `
              try {
                const t = localStorage.getItem('kaskitax7-theme');
                if (t === 'dark' || (!t && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
                  document.documentElement.classList.add('dark');
                }
              } catch (e) {}
            `
          }}
        />
      </head>
      <body className="font-sans antialiased min-h-screen">{children}</body>
    </html>
  );
}
