-- =========================================================
-- KAS KITA X-7 — ROW LEVEL SECURITY (RLS) & TRIGGER KEAMANAN
-- Jalankan SETELAH schema.sql, di SQL Editor Supabase.
-- Aman dijalankan ulang (idempotent).
-- =========================================================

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

-- ===== FUNGSI BANTU (dengan search_path terkunci & cek status aktif) =====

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

create or replace function public.current_user_role()
returns text
language sql security definer stable
set search_path = public
as $$
  select role from public.profiles
  where id = auth.uid()
    and status = 'aktif'
    and deleted_at is null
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

-- ===== TRIGGER KEAMANAN KOLOM (mencegah privilege escalation via REST API) =====

-- 1) Proteksi kolom sensitif tabel profiles
create or replace function public.protect_profile_columns()
returns trigger
language plpgsql security definer
set search_path = public
as $$
begin
  -- Izinkan eksekusi dari SQL Editor / service_role (tidak ada JWT user)
  if auth.uid() is null or auth.role() = 'service_role' then
    return new;
  end if;

  if not public.is_admin() then
    -- Non-admin (Bendahara maupun Anggota) tidak boleh mengelola akun user lain
    if old.id is distinct from auth.uid() then
      raise exception 'Akses ditolak: hanya administrator yang boleh mengelola akun user lain';
    end if;

    -- Non-admin hanya boleh mengubah foto profil dirinya sendiri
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

-- 2) Proteksi soft-delete/restore income agar hanya admin yang bisa mengubah deleted_at
create or replace function public.protect_soft_delete_admin_only()
returns trigger
language plpgsql security definer
set search_path = public
as $$
begin
  if auth.uid() is null or auth.role() = 'service_role' then
    return new;
  end if;

  if new.deleted_at is distinct from old.deleted_at and not public.is_admin() then
    raise exception 'Akses ditolak: hanya administrator yang boleh menghapus atau memulihkan data';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_protect_income_delete on public.income;
create trigger trg_protect_income_delete
  before update on public.income
  for each row execute function public.protect_soft_delete_admin_only();

-- 3) Proteksi expenses: soft-delete admin-only + cegah self-approval & manipulasi nominal
create or replace function public.protect_expense_update()
returns trigger
language plpgsql security definer
set search_path = public
as $$
begin
  if auth.uid() is null or auth.role() = 'service_role' then
    return new;
  end if;

  if new.deleted_at is distinct from old.deleted_at and not public.is_admin() then
    raise exception 'Akses ditolak: hanya administrator yang boleh menghapus atau memulihkan pengeluaran';
  end if;

  if not public.is_admin() then
    -- Cegah bendahara meng-approve pengajuan dirinya sendiri
    if old.status = 'pending' and new.status = 'approved' and old.diajukan_oleh = auth.uid() then
      raise exception 'Akses ditolak: tidak boleh menyetujui pengeluaran yang diajukan sendiri';
    end if;

    -- Jika nominal diubah melebihi batas 100.000 pada data approved/pending, paksa pending
    if new.nominal > 100000 and new.nominal is distinct from old.nominal and new.status = 'approved' then
      raise exception 'Pengeluaran di atas Rp 100.000 wajib berstatus pending untuk persetujuan';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_protect_expense_update on public.expenses;
create trigger trg_protect_expense_update
  before update on public.expenses
  for each row execute function public.protect_expense_update();

-- 4) Proteksi messages: penerima hanya boleh mengubah kolom dibaca
create or replace function public.protect_message_columns()
returns trigger
language plpgsql security definer
set search_path = public
as $$
begin
  if auth.uid() is null or auth.role() = 'service_role' then
    return new;
  end if;

  if not public.is_admin() then
    if new.id is distinct from old.id
      or new.dari is distinct from old.dari
      or new.ke is distinct from old.ke
      or new.isi is distinct from old.isi
      or new.created_at is distinct from old.created_at
    then
      raise exception 'Akses ditolak: isi dan metadata pesan tidak boleh diubah';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_protect_message_columns on public.messages;
create trigger trg_protect_message_columns
  before update on public.messages
  for each row execute function public.protect_message_columns();

-- ===== PROFILES POLICIES =====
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

-- ===== CASH SETTINGS POLICIES =====
drop policy if exists "cash_settings_select_all" on public.cash_settings;
drop policy if exists "cash_settings_write_staff" on public.cash_settings;
drop policy if exists "cash_settings_insert_staff" on public.cash_settings;
drop policy if exists "cash_settings_update_staff" on public.cash_settings;
drop policy if exists "cash_settings_delete_admin" on public.cash_settings;

create policy "cash_settings_select_all" on public.cash_settings
  for select using (public.is_active_user());
create policy "cash_settings_insert_staff" on public.cash_settings
  for insert with check (public.is_staff());
create policy "cash_settings_update_staff" on public.cash_settings
  for update using (public.is_staff()) with check (public.is_staff());
create policy "cash_settings_delete_admin" on public.cash_settings
  for delete using (public.is_admin());

-- ===== IURAN PAYMENTS POLICIES =====
drop policy if exists "iuran_select_all" on public.iuran_payments;
drop policy if exists "iuran_write_staff" on public.iuran_payments;

create policy "iuran_select_all" on public.iuran_payments
  for select using (public.is_active_user());
create policy "iuran_write_staff" on public.iuran_payments
  for all using (public.is_staff()) with check (public.is_staff());

-- ===== INCOME POLICIES =====
-- Bendahara HANYA boleh menambah (INSERT); Edit & Hapus khusus Admin.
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

-- ===== EXPENSES POLICIES =====
-- Bendahara HANYA boleh menambah (INSERT); Edit, Approve & Hapus khusus Admin.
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

-- ===== MESSAGES POLICIES =====
drop policy if exists "messages_select_own" on public.messages;
drop policy if exists "messages_insert_staff" on public.messages;
drop policy if exists "messages_update_recipient" on public.messages;

create policy "messages_select_own" on public.messages
  for select using (
    public.is_active_user() and (ke = auth.uid() or dari = auth.uid() or public.is_admin())
  );
create policy "messages_insert_staff" on public.messages
  for insert with check (public.is_staff() and dari = auth.uid());
create policy "messages_update_recipient" on public.messages
  for update
  using (public.is_active_user() and (ke = auth.uid() or public.is_admin()))
  with check (public.is_active_user() and (ke = auth.uid() or public.is_admin()));

-- ===== ANNOUNCEMENTS POLICIES =====
drop policy if exists "announcements_select_all" on public.announcements;
drop policy if exists "announcements_write_staff" on public.announcements;

create policy "announcements_select_all" on public.announcements
  for select using (public.is_active_user());
create policy "announcements_write_staff" on public.announcements
  for all using (public.is_staff()) with check (public.is_staff());

-- ===== AUDIT LOG POLICIES =====
drop policy if exists "audit_select_staff" on public.audit_log;
drop policy if exists "audit_insert_staff" on public.audit_log;

create policy "audit_select_staff" on public.audit_log
  for select using (public.is_staff());
create policy "audit_insert_staff" on public.audit_log
  for insert with check (public.is_staff() and actor_id = auth.uid());

-- ===== ACCOUNTS (SUMBER DANA) POLICIES =====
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

-- ===== CLASS GOALS (TARGET DANA KELAS) POLICIES =====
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
