-- =========================================================
-- KAS KITA X-7 — MIGRASI AMAN (NON-DESTRUKTIF) RBAC BARU + OCR
-- AMAN UNTUK DATA LAMA: Tidak ada DROP TABLE, TRUNCATE, atau DELETE.
-- Semua data user (auth.users & public.profiles), iuran, pemasukan,
-- pengeluaran, pesan, pengumuman, dan audit_log TETAP UTUH 100%.
-- =========================================================

-- 1) Tambah kolom OCR & relasi opsional secara aman (jika belum ada)
alter table public.expenses
  add column if not exists ocr_text text;

alter table public.income
  add column if not exists iuran_payment_id uuid references public.iuran_payments(id) on delete set null;

create table if not exists public.accounts (
  id uuid primary key default gen_random_uuid(),
  nama text not null,
  tipe text not null check (tipe in ('tunai','ewallet','bank')) default 'tunai',
  saldo_awal numeric not null default 0 check (saldo_awal >= 0),
  nomor_referensi text,
  created_at timestamptz not null default now()
);

create table if not exists public.class_goals (
  id uuid primary key default gen_random_uuid(),
  nama text not null,
  target_nominal numeric not null check (target_nominal > 0),
  terkumpul_nominal numeric not null default 0 check (terkumpul_nominal >= 0),
  deadline date,
  warna text not null default '#3e7d26',
  created_at timestamptz not null default now()
);

alter table public.income
  add column if not exists account_id uuid references public.accounts(id) on delete set null;

alter table public.expenses
  add column if not exists account_id uuid references public.accounts(id) on delete set null;

create unique index if not exists idx_income_iuran_active
  on public.income(iuran_payment_id)
  where iuran_payment_id is not null and deleted_at is null;

-- 2) Aktifkan RLS pada semua tabel (tidak menghapus data)
alter table public.profiles enable row level security;
alter table public.cash_settings enable row level security;
alter table public.iuran_payments enable row level security;
alter table public.income enable row level security;
alter table public.expenses enable row level security;
alter table public.messages enable row level security;
alter table public.announcements enable row level security;
alter table public.audit_log enable row level security;
alter table public.accounts enable row level security;
alter table public.class_goals enable row level security;

-- 3) Fungsi bantu keamanan (terkunci search_path & wajib status aktif)
create or replace function public.is_active_user()
returns boolean
language sql security definer stable
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and status = 'aktif'
      and deleted_at is null
  )
$$;

create or replace function public.is_staff()
returns boolean
language sql security definer stable
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and role in ('admin','bendahara')
      and status = 'aktif'
      and deleted_at is null
  )
$$;

create or replace function public.is_admin()
returns boolean
language sql security definer stable
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and role = 'admin'
      and status = 'aktif'
      and deleted_at is null
  )
$$;

-- 4) Trigger proteksi kolom profiles:
--    HANYA Admin yang boleh mengelola akun user lain atau mengubah role/status/deleted_at/nama/NIS/username.
--    Bendahara & Anggota hanya boleh memperbarui foto profil miliknya sendiri.
create or replace function public.protect_profile_columns()
returns trigger
language plpgsql security definer
set search_path = public
as $$
begin
  if auth.uid() is null or auth.role() = 'service_role' then
    return new;
  end if;

  if not public.is_admin() then
    if old.id is distinct from auth.uid() then
      raise exception 'Akses ditolak: hanya administrator yang boleh mengelola akun user lain';
    end if;

    if new.id is distinct from old.id
      or new.role is distinct from old.role
      or new.status is distinct from old.status
      or new.deleted_at is distinct from old.deleted_at
      or new.username is distinct from old.username
      or new.nis is distinct from old.nis
      or new.full_name is distinct from old.full_name
      or new.created_at is distinct from old.created_at
    then
      raise exception 'Akses ditolak: hanya administrator yang boleh mengubah kolom ini';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_protect_profile_columns on public.profiles;
create trigger trg_protect_profile_columns
  before update on public.profiles
  for each row execute function public.protect_profile_columns();

-- 5) Perbarui Policy PROFILES (Manajemen Akun = ADMIN ONLY)
drop policy if exists "profiles_select_all" on public.profiles;
drop policy if exists "profiles_insert_admin" on public.profiles;
drop policy if exists "profiles_update_staff" on public.profiles;
drop policy if exists "profiles_update_admin_or_self" on public.profiles;
drop policy if exists "profiles_delete_admin" on public.profiles;

create policy "profiles_select_all" on public.profiles
  for select using (public.is_active_user() or id = auth.uid());
create policy "profiles_insert_admin" on public.profiles
  for insert with check (public.is_admin());
create policy "profiles_update_admin_or_self" on public.profiles
  for update
  using (public.is_admin() or (auth.uid() = id and public.is_active_user()))
  with check (public.is_admin() or (auth.uid() = id and public.is_active_user()));
create policy "profiles_delete_admin" on public.profiles
  for delete using (public.is_admin());

-- 6) Perbarui Policy INCOME (Bendahara HANYA INSERT, Edit & Hapus = ADMIN ONLY)
drop policy if exists "income_select_all" on public.income;
drop policy if exists "income_insert_staff" on public.income;
drop policy if exists "income_update_staff" on public.income;
drop policy if exists "income_update_admin" on public.income;
drop policy if exists "income_delete_admin" on public.income;

create policy "income_select_all" on public.income
  for select using (public.is_active_user());
create policy "income_insert_staff" on public.income
  for insert with check (public.is_staff() and nominal > 0 and deleted_at is null);
create policy "income_update_admin" on public.income
  for update using (public.is_admin()) with check (public.is_admin() and nominal > 0);
create policy "income_delete_admin" on public.income
  for delete using (public.is_admin());

-- 7) Perbarui Policy EXPENSES (Bendahara HANYA INSERT, Edit/Approve/Hapus = ADMIN ONLY)
drop policy if exists "expenses_select_all" on public.expenses;
drop policy if exists "expenses_insert_staff" on public.expenses;
drop policy if exists "expenses_update_staff" on public.expenses;
drop policy if exists "expenses_update_admin" on public.expenses;
drop policy if exists "expenses_delete_admin" on public.expenses;

create policy "expenses_select_all" on public.expenses
  for select using (public.is_active_user());
create policy "expenses_insert_staff" on public.expenses
  for insert with check (
    public.is_staff()
    and nominal > 0
    and deleted_at is null
    and (public.is_admin() or nominal <= 100000 or status = 'pending')
  );
create policy "expenses_update_admin" on public.expenses
  for update using (public.is_admin()) with check (public.is_admin() and nominal > 0);
create policy "expenses_delete_admin" on public.expenses
  for delete using (public.is_admin());

-- 8) ACCOUNTS & CLASS GOALS (Staff boleh tambah/lihat, hapus khusus Admin)
drop policy if exists "accounts_select_all" on public.accounts;
drop policy if exists "accounts_write_staff" on public.accounts;
drop policy if exists "accounts_insert_staff" on public.accounts;
drop policy if exists "accounts_update_admin" on public.accounts;
drop policy if exists "accounts_delete_admin" on public.accounts;

create policy "accounts_select_all" on public.accounts
  for select using (public.is_active_user());
create policy "accounts_insert_staff" on public.accounts
  for insert with check (public.is_staff());
create policy "accounts_update_admin" on public.accounts
  for update using (public.is_admin()) with check (public.is_admin());
create policy "accounts_delete_admin" on public.accounts
  for delete using (public.is_admin());

drop policy if exists "class_goals_select_all" on public.class_goals;
drop policy if exists "class_goals_write_staff" on public.class_goals;
drop policy if exists "class_goals_insert_staff" on public.class_goals;
drop policy if exists "class_goals_update_staff" on public.class_goals;
drop policy if exists "class_goals_delete_admin" on public.class_goals;

create policy "class_goals_select_all" on public.class_goals
  for select using (public.is_active_user());
create policy "class_goals_insert_staff" on public.class_goals
  for insert with check (public.is_staff());
create policy "class_goals_update_staff" on public.class_goals
  for update using (public.is_staff()) with check (public.is_staff());
create policy "class_goals_delete_admin" on public.class_goals
  for delete using (public.is_admin());

-- 9) Verifikasi: pastikan SEMUA data user sebelumnya tetap ada!
select id, username, nis, full_name, role, status
from public.profiles
where deleted_at is null
order by role, full_name;
