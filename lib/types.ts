export type Role = "admin" | "bendahara" | "anggota";
export type Status = "aktif" | "nonaktif";

export interface Profile {
  id: string;
  username: string;
  nis: string;
  full_name: string;
  role: Role;
  photo_url: string | null;
  status: Status;
  created_at: string;
  deleted_at: string | null;
}

export interface IuranPayment {
  id: string;
  profile_id: string;
  tahun: number;
  bulan: number; // 1-12
  minggu: number; // 1-4
  status: "lunas" | "belum_lunas";
  nominal: number;
  paid_at: string | null;
  updated_by: string | null;
  created_at: string;
}

export interface Income {
  id: string;
  sumber: string;
  kategori: string;
  nominal: number;
  tanggal: string;
  iuran_payment_id: string | null;
  account_id?: string | null;
  dicatat_oleh: string | null;
  deleted_at: string | null;
  created_at: string;
}

export interface Expense {
  id: string;
  kategori: string;
  deskripsi: string;
  ocr_text?: string | null;
  nominal: number;
  tanggal: string;
  bukti_url: string | null;
  account_id?: string | null;
  status: "pending" | "approved" | "ditolak";
  diajukan_oleh: string | null;
  disetujui_oleh: string | null;
  deleted_at: string | null;
  created_at: string;
}

export interface Message {
  id: string;
  dari: string;
  ke: string;
  isi: string;
  dibaca: boolean;
  created_at: string;
}

export interface CashSetting {
  id: number;
  frekuensi: "mingguan" | "bulanan" | "insidental";
  nominal: number;
  saldo_reset_at: string | null;
  updated_at: string;
}

export interface FundAccount {
  id: string;
  nama: string;
  tipe: "tunai" | "ewallet" | "bank";
  saldo_awal: number;
  nomor_referensi: string | null;
  created_at: string;
}

export interface ClassGoal {
  id: string;
  nama: string;
  target_nominal: number;
  terkumpul_nominal: number;
  deadline: string | null;
  warna: string;
  created_at: string;
}
