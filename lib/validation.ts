// Shared server-side validation & file upload helpers for KAS KITA X-7

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const USERNAME_REGEX = /^[a-zA-Z0-9._-]{3,32}$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export const ALLOWED_ROLES = ["admin", "bendahara", "anggota"] as const;
export const ALLOWED_STATUSES = ["aktif", "nonaktif"] as const;
export const ALLOWED_FREKUENSI = ["mingguan", "bulanan", "insidental"] as const;
export const ALLOWED_EXPENSE_DECISIONS = ["approved", "ditolak"] as const;
export const ALLOWED_IURAN_STATUSES = ["lunas", "belum_lunas"] as const;
export const ALLOWED_TRASH_TABLES = ["profiles", "income", "expenses"] as const;
export const ALLOWED_ACCOUNT_TYPES = ["tunai", "ewallet", "bank"] as const;

const HEX_COLOR_REGEX = /^#[0-9a-f]{6}$/i;

export function isValidHexColor(value: string): boolean {
  return HEX_COLOR_REGEX.test(value);
}

export function parseNonNegativeAmount(raw: FormDataEntryValue | null, max = 1_000_000_000): number | null {
  const num = Number(raw);
  if (!Number.isFinite(num) || num < 0 || num > max) return null;
  return Math.round(num);
}

export type TrashTable = (typeof ALLOWED_TRASH_TABLES)[number];

export function isValidUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

export function isValidUsername(value: string): boolean {
  return USERNAME_REGEX.test(value);
}

export function isValidDate(value: string): boolean {
  if (!DATE_REGEX.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return false;
  return parsed.toISOString().slice(0, 10) === value;
}

export function parsePositiveAmount(raw: FormDataEntryValue | null, max = 1_000_000_000): number | null {
  const num = Number(raw);
  if (!Number.isFinite(num) || num <= 0 || num > max) return null;
  return Math.round(num);
}

export function parseIntInRange(
  raw: FormDataEntryValue | null,
  min: number,
  max: number
): number | null {
  const num = Number(raw);
  if (!Number.isInteger(num) || num < min || num > max) return null;
  return num;
}

export function sanitizeText(raw: FormDataEntryValue | null, maxLength = 500): string {
  return String(raw || "")
    .trim()
    .replace(/\u0000/g, "")
    .slice(0, maxLength);
}

export function assertOneOf<T extends string>(value: string, allowed: readonly T[]): value is T {
  return (allowed as readonly string[]).includes(value);
}

// ===== Safe File Upload Validation (magic bytes + MIME + extension + size) =====

const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // 2 MB
const MAX_RECEIPT_BYTES = 5 * 1024 * 1024; // 5 MB

export interface ValidatedFile {
  buffer: Buffer;
  ext: string;
  contentType: string;
}

function matchesMagicBytes(buf: Buffer): { ext: string; contentType: string } | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { ext: "jpg", contentType: "image/jpeg" };
  }
  if (
    buf.length >= 8 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return { ext: "png", contentType: "image/png" };
  }
  if (
    buf.length >= 12 &&
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return { ext: "webp", contentType: "image/webp" };
  }
  if (
    buf.length >= 6 &&
    (buf.subarray(0, 6).toString("ascii") === "GIF87a" ||
      buf.subarray(0, 6).toString("ascii") === "GIF89a")
  ) {
    return { ext: "gif", contentType: "image/gif" };
  }
  if (buf.length >= 5 && buf.subarray(0, 5).toString("ascii") === "%PDF-") {
    return { ext: "pdf", contentType: "application/pdf" };
  }
  return null;
}

export async function validateUploadedFile(
  file: File | null,
  options: { allowPdf?: boolean; maxBytes?: number } = {}
): Promise<{ ok: true; file: ValidatedFile | null } | { ok: false; error: string }> {
  if (!file || typeof file !== "object" || file.size === 0) {
    return { ok: true, file: null };
  }

  const maxBytes = options.maxBytes ?? (options.allowPdf ? MAX_RECEIPT_BYTES : MAX_AVATAR_BYTES);
  if (file.size > maxBytes) {
    return { ok: false, error: "file_terlalu_besar" };
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const detected = matchesMagicBytes(buffer);

  if (!detected) {
    return { ok: false, error: "tipe_file_tidak_diizinkan" };
  }

  // Blokir SVG / HTML / executable secara tegas — hanya izinkan gambar raster (dan PDF jika diizinkan)
  if (detected.contentType === "application/pdf" && !options.allowPdf) {
    return { ok: false, error: "tipe_file_tidak_diizinkan" };
  }

  // Cek ekstensi nama file jika ada agar konsisten
  const rawExt = (file.name || "").toLowerCase().split(".").pop() || "";
  const blockedExts = ["svg", "html", "htm", "js", "mjs", "php", "exe", "sh", "xml"];
  if (blockedExts.includes(rawExt)) {
    return { ok: false, error: "tipe_file_tidak_diizinkan" };
  }

  return {
    ok: true,
    file: {
      buffer,
      ext: detected.ext,
      contentType: detected.contentType
    }
  };
}
