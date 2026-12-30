"use client";
import { useState } from "react";
import { ImageIcon } from "./Icons";

function extractSuggestedTotal(text: string): number | null {
  const lines = text.split(/\r?\n/);
  const candidateAmounts: number[] = [];

  for (const line of lines) {
    const isTotalLine = /total|jumlah|bayar|tunai|grand/i.test(line);
    const matches = line.match(/(?:rp\.?\s*)?\d{1,3}(?:[.,]\d{3})+(?:[.,]\d{2})?/gi);
    if (!matches) continue;
    for (const raw of matches) {
      const cleaned = raw.replace(/[^0-9]/g, "");
      // Jika ada 2 digit desimal ",00" di akhir
      const val = /,00$|\.00$/.test(raw)
        ? Math.floor(Number(cleaned) / 100)
        : Number(cleaned);
      if (Number.isFinite(val) && val >= 500 && val <= 100_000_000) {
        candidateAmounts.push(isTotalLine ? val * 1 : val);
        if (isTotalLine) return val;
      }
    }
  }

  return candidateAmounts.length > 0 ? Math.max(...candidateAmounts) : null;
}

export default function ReceiptOcrInput({
  onSuggestedAmount,
  onSuggestedDescription
}: {
  onSuggestedAmount?: (amount: number) => void;
  onSuggestedDescription?: (desc: string) => void;
}) {
  const [ocrText, setOcrText] = useState("");
  const [scanning, setScanning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) {
      setOcrText("");
      setStatusMsg(null);
      return;
    }

    if (file.type === "application/pdf") {
      setStatusMsg("File PDF dipilih. Ekstraksi OCR otomatis hanya berlaku untuk foto/gambar struk.");
      return;
    }

    if (!file.type.startsWith("image/")) {
      setStatusMsg("Format file harus gambar (JPG/PNG/WebP/GIF) atau PDF.");
      return;
    }

    setScanning(true);
    setProgress(5);
    setStatusMsg("Menyiapkan pemindai OCR…");

    try {
      const { createWorker } = await import("tesseract.js");
      const worker = await createWorker(["ind", "eng"], 1, {
        logger: (m: { status: string; progress?: number }) => {
          if (typeof m.progress === "number") {
            setProgress(Math.max(5, Math.round(m.progress * 100)));
          }
          if (m.status === "recognizing text") {
            setStatusMsg("Membaca teks dari foto struk…");
          }
        }
      });

      const {
        data: { text }
      } = await worker.recognize(file);
      await worker.terminate();

      const cleaned = text.trim();
      setOcrText(cleaned);

      if (cleaned) {
        setStatusMsg("Teks struk berhasil diekstrak! Silakan periksa sebelum menyimpan.");
        const firstLine = cleaned
          .split(/\r?\n/)
          .map((l) => l.trim())
          .find((l) => l.length >= 3);
        if (firstLine && onSuggestedDescription) {
          onSuggestedDescription(firstLine.slice(0, 120));
        }
        const total = extractSuggestedTotal(cleaned);
        if (total && onSuggestedAmount) {
          onSuggestedAmount(total);
        }
      } else {
        setStatusMsg("Tidak ada teks terbaca dari foto ini. Kamu tetap bisa mengetik catatan manual.");
      }
    } catch {
      setStatusMsg("Gagal memindai OCR otomatis (pastikan koneksi aktif saat pertama kali memindai). Foto struk tetap akan disimpan.");
    } finally {
      setScanning(false);
    }
  }

  return (
    <div className="space-y-2.5">
      <div>
        <label className="text-xs font-semibold text-[var(--text-muted)] mb-1 flex items-center gap-1.5">
          <ImageIcon className="w-3.5 h-3.5" />
          Foto Bukti Struk / PDF (otomatis scan OCR, maks. 5 MB)
        </label>
        <input
          name="bukti"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif,application/pdf"
          capture="environment"
          onChange={handleFileChange}
          className="input-field text-xs"
        />
      </div>

      {scanning && (
        <div className="rounded-xl bg-jungle-50 dark:bg-jungle-800/60 border border-jungle-200 dark:border-jungle-700 p-3 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-semibold text-jungle-800 dark:text-jungle-200">
            <span>{statusMsg || "Memindai struk…"}</span>
            <span>{progress}%</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-jungle-200 dark:bg-jungle-700 overflow-hidden">
            <div
              className="h-full bg-jungle-600 transition-all duration-200"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {!scanning && statusMsg && (
        <p className="text-[11px] text-jungle-700 dark:text-jungle-300 bg-jungle-50/70 dark:bg-jungle-800/40 rounded-lg px-2.5 py-1.5">
          {statusMsg}
        </p>
      )}

      <div>
        <label className="text-[11px] font-semibold text-[var(--text-muted)] mb-1 block">
          Hasil Ekstraksi Teks Struk (OCR) — dapat diedit sebelum disimpan
        </label>
        <textarea
          name="ocr_text"
          value={ocrText}
          onChange={(e) => setOcrText(e.target.value)}
          rows={3}
          maxLength={5000}
          placeholder="Teks item & rincian dari foto struk akan terisi otomatis di sini…"
          className="input-field text-xs font-mono"
        />
      </div>
    </div>
  );
}
