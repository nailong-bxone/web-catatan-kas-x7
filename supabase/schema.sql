-- =========================================================
-- KAS KITA X-7 — SKEMA DATABASE SUPABASE
-- Jalankan file ini di: Supabase Dashboard > SQL Editor > New query
-- =========================================================

create extension if not exists "pgcrypto";

-- 1. PROFIL (terhubung ke auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  nis text unique not null,
  full_name text not null,
  role text not null check (role in ('admin','bendahara','anggota')) default 'anggota',
  photo_url text,
  status text not null check (status in ('aktif','nonaktif')) default 'aktif',
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

-- 2. PENGATURAN MASTER KAS
create table if not exists public.cash_settings (
  id serial primary key,
  frekuensi text not null check (frekuensi in ('mingguan','bulanan','insidental')) default 'mingguan',
  nominal numeric not null default 10000 check (nominal > 0),
  saldo_reset_at timestamptz,
  updated_at timestamptz not null default now()
);

-- 3. MATRIX PEMBAYARAN IURAN (per minggu per bulan per tahun)
create table if not exists public.iuran_payments (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  tahun int not null check (tahun between 2000 and 2100),
  bulan int not null check (bulan between 1 and 12),
  minggu int not null check (minggu between 1 and 4),
  status text not null check (status in ('lunas','belum_lunas')) default 'belum_lunas',
  nominal numeric not null default 10000 check (nominal > 0),
  paid_at timestamptz,
  updated_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  unique (profile_id, tahun, bulan, minggu)
);

-- 4. PEMASUKAN
create table if not exists public.income (
  id uuid primary key default gen_random_uuid(),
  sumber text not null,
  kategori text not null default 'Lainnya',
  nominal numeric not null check (nominal > 0),
  tanggal date not null default current_date,
  iuran_payment_id uuid references public.iuran_payments(id) on delete set null,
  dicatat_oleh uuid references public.profiles(id),
  deleted_at timestamptz,
  created_at timestamptz not null default now()
);

-- Pastikan migrasi aman jika tabel income sudah pernah dibuat sebelumnya
alter table public.income
  add column if not exists iuran_payment_id uuid references public.iuran_payments(id) on delete set null;

-- 5. PENGELUARAN
create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  kategori text not null default 'Lainnya',
  deskripsi text not null,
  ocr_text text,
  nominal numeric not null check (nominal > 0),
  tanggal date not null default current_date,
  bukti_url text,
  status text not null check (status in ('pending','approved','ditolak')) default 'approved',
  diajukan_oleh uuid references public.profiles(id),
  disetujui_oleh uuid references public.profiles(id),
  deleted_at timestamptz,
  created_at timestamptz not null default now()
);

-- Pastikan migrasi aman jika tabel expenses sudah pernah dibuat sebelumnya
alter table public.expenses
  add column if not exists ocr_text text;

-- 6. PESAN PRIBADI (admin/bendahara -> user tertentu)
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  dari uuid not null references public.profiles(id) on delete cascade,
  ke uuid not null references public.profiles(id) on delete cascade,
  isi text not null,
  dibaca boolean not null default false,
  created_at timestamptz not null default now()
);

-- 7. PAPAN PENGUMUMAN (broadcast, tampil di dashboard semua orang)
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  judul text not null,
  isi text not null,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

-- 8. AUDIT LOG
create table if not exists public.audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id),
  aksi text not null,
  detail jsonb not null default '{}',
  created_at timestamptz not null default now()
);

-- 9. SUMBER DANA / ACCOUNTS (Tunai Bendahara, E-Wallet, Rekening Kelas)
create table if not exists public.accounts (
  id uuid primary key default gen_random_uuid(),
  nama text not null,
  tipe text not null check (tipe in ('tunai','ewallet','bank')) default 'tunai',
  saldo_awal numeric not null default 0 check (saldo_awal >= 0),
  nomor_referensi text,
  created_at timestamptz not null default now()
);

-- 10. TARGET DANA KELAS (Savings / Goals)
create table if not exists public.class_goals (
  id uuid primary key default gen_random_uuid(),
  nama text not null,
  target_nominal numeric not null check (target_nominal > 0),
  terkumpul_nominal numeric not null default 0 check (terkumpul_nominal >= 0),
  deadline date,
  warna text not null default '#3e7d26',
  created_at timestamptz not null default now()
);

-- Kolom opsional sumber dana pada income & expenses
alter table public.income
  add column if not exists account_id uuid references public.accounts(id) on delete set null;

alter table public.expenses
  add column if not exists account_id uuid references public.accounts(id) on delete set null;

create index if not exists idx_iuran_tahun_bulan on public.iuran_payments(tahun, bulan);
create index if not exists idx_income_tanggal on public.income(tanggal);
create unique index if not exists idx_income_iuran_active
  on public.income(iuran_payment_id)
  where iuran_payment_id is not null and deleted_at is null;
create index if not exists idx_expenses_tanggal on public.expenses(tanggal);
create index if not exists idx_messages_ke on public.messages(ke);
create index if not exists idx_audit_created on public.audit_log(created_at desc);
