// Crisp zero-dependency SVG icons for KAS KITA X-7

interface IconProps {
  className?: string;
}

export function HomeIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5" />
      <path d="M9.5 21v-6a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v6" />
    </svg>
  );
}

export function WalletIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-2" />
      <path d="M3 7h16a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-3a2 2 0 0 1-2-2v0a2 2 0 0 1 2-2h5" />
      <circle cx="16.5" cy="12" r="0.8" fill="currentColor" />
    </svg>
  );
}

export function ReceiptIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 3h16v18l-2.5-1.5L15 21l-3-1.5L9 21l-2.5-1.5L4 21V3Z" />
      <path d="M8 8h8M8 12h8M8 16h5" />
    </svg>
  );
}

export function UsersIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

export function MailIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <path d="m3.5 6.5 8.5 6.5 8.5-6.5" />
    </svg>
  );
}

export function ArrowDownLeftIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 7 7 17" />
      <path d="M17 17H7V7" />
    </svg>
  );
}

export function ArrowUpRightIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M7 17 17 7" />
      <path d="M7 7h10v10" />
    </svg>
  );
}

export function SettingsIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.66.09 1.24.47 1.51 1H21a2 2 0 1 1 0 4h-.09c-.53.07-1 .37-1.51 1Z" />
    </svg>
  );
}

export function ScrollIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 21h12a2 2 0 0 0 2-2v-2H10v2a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v3h4" />
      <path d="M19 17V5a2 2 0 0 0-2-2H4" />
      <path d="M10 8h5M10 12h5" />
    </svg>
  );
}

export function TrashIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 6h18" />
      <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6M14 11v6" />
    </svg>
  );
}

export function PlusIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

export function XIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  );
}

export function SearchIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}

export function ChevronLeftIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m15 18-6-6 6-6" />
    </svg>
  );
}

export function ChevronRightIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m9 18 6-6-6-6" />
    </svg>
  );
}

export function MenuIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 6h16M4 12h16M4 18h16" />
    </svg>
  );
}

export function SunIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
    </svg>
  );
}

export function MoonIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z" />
    </svg>
  );
}

export function LogoutIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <path d="m16 17 5-5-5-5M21 12H9" />
    </svg>
  );
}

export function TargetIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1.5" fill="currentColor" />
    </svg>
  );
}

export function CheckIcon({ className = "w-4 h-4" }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="m5 12 5 5L20 7" />
    </svg>
  );
}

export function BellIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </svg>
  );
}

export function BankIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="m3 10 9-6 9 6" />
      <path d="M5 10v8M9 10v8M15 10v8M19 10v8M3 18h18M2 21h20" />
    </svg>
  );
}

export function ImageIcon({ className = "w-4 h-4" }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="16" rx="2.5" />
      <circle cx="8.5" cy="9.5" r="1.5" />
      <path d="m21 15-5-5L5 20" />
    </svg>
  );
}

// Category Icon + Color Metadata (shared across Dashboard donut, category grid & Transactions)
export interface CategoryMeta {
  key: string;
  label: string;
  color: string;
  bgClass: string;
  textClass: string;
  emoji: string;
  type: "income" | "expense" | "both";
}

export const CATEGORY_LIST: CategoryMeta[] = [
  { key: "Iuran Kas", label: "Iuran Kas", color: "#2d9d57", bgClass: "bg-emerald-100 dark:bg-emerald-900/50", textClass: "text-emerald-700 dark:text-emerald-300", emoji: "💰", type: "income" },
  { key: "Sumbangan", label: "Sumbangan", color: "#0ea5e9", bgClass: "bg-sky-100 dark:bg-sky-900/50", textClass: "text-sky-700 dark:text-sky-300", emoji: "🤝", type: "income" },
  { key: "Dana Acara", label: "Dana Acara", color: "#8b5cf6", bgClass: "bg-violet-100 dark:bg-violet-900/50", textClass: "text-violet-700 dark:text-violet-300", emoji: "🎉", type: "both" },
  { key: "Fotokopi", label: "Fotokopi", color: "#f59e0b", bgClass: "bg-amber-100 dark:bg-amber-900/50", textClass: "text-amber-700 dark:text-amber-300", emoji: "🖨️", type: "expense" },
  { key: "Kebersihan", label: "Kebersihan", color: "#14b8a6", bgClass: "bg-teal-100 dark:bg-teal-900/50", textClass: "text-teal-700 dark:text-teal-300", emoji: "🧹", type: "expense" },
  { key: "Acara/Event", label: "Acara/Event", color: "#ec4899", bgClass: "bg-pink-100 dark:bg-pink-900/50", textClass: "text-pink-700 dark:text-pink-300", emoji: "🎈", type: "expense" },
  { key: "Jenguk Sakit", label: "Jenguk Sakit", color: "#f43f5e", bgClass: "bg-rose-100 dark:bg-rose-900/50", textClass: "text-rose-700 dark:text-rose-300", emoji: "💐", type: "expense" },
  { key: "Perlengkapan", label: "Perlengkapan", color: "#6366f1", bgClass: "bg-indigo-100 dark:bg-indigo-900/50", textClass: "text-indigo-700 dark:text-indigo-300", emoji: "📦", type: "expense" },
  { key: "Konsumsi", label: "Konsumsi", color: "#f97316", bgClass: "bg-orange-100 dark:bg-orange-900/50", textClass: "text-orange-700 dark:text-orange-300", emoji: "🍱", type: "expense" },
  { key: "Lainnya", label: "Lainnya", color: "#64748b", bgClass: "bg-slate-100 dark:bg-slate-800", textClass: "text-slate-700 dark:text-slate-300", emoji: "🏷️", type: "both" }
];

// Map legacy kategori labels cleanly to canonical meta
export function getCategoryMeta(raw: string): CategoryMeta {
  const norm = (raw || "Lainnya").toLowerCase();
  if (norm.includes("iuran")) return CATEGORY_LIST[0];
  if (norm.includes("sumbang")) return CATEGORY_LIST[1];
  if (norm.includes("dana acara")) return CATEGORY_LIST[2];
  if (norm.includes("fotokopi") || norm.includes("modul")) return CATEGORY_LIST[3];
  if (norm.includes("bersih")) return CATEGORY_LIST[4];
  if (norm.includes("acara") || norm.includes("pensi") || norm.includes("event")) return CATEGORY_LIST[5];
  if (norm.includes("duka") || norm.includes("sosial") || norm.includes("sakit") || norm.includes("jenguk")) return CATEGORY_LIST[6];
  if (norm.includes("perlengkapan")) return CATEGORY_LIST[7];
  if (norm.includes("konsumsi")) return CATEGORY_LIST[8];
  const exact = CATEGORY_LIST.find((c) => c.key.toLowerCase() === norm);
  return exact || CATEGORY_LIST[9];
}

export const DASHBOARD_RING_CATEGORIES = [
  "Iuran Kas",
  "Fotokopi",
  "Kebersihan",
  "Acara/Event",
  "Jenguk Sakit",
  "Perlengkapan",
  "Konsumsi",
  "Lainnya"
] as const;

export const EXPENSE_CATEGORIES = [
  "Fotokopi",
  "Kebersihan",
  "Acara/Event",
  "Jenguk Sakit",
  "Perlengkapan",
  "Konsumsi",
  "Lainnya"
] as const;

export const INCOME_CATEGORIES = [
  "Iuran Kas",
  "Sumbangan",
  "Dana Acara",
  "Lainnya"
] as const;
