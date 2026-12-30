-- =========================================================
-- KAS KITA X-7 — SETUP STORAGE BUCKET + ADMIN PERTAMA
-- Jalankan SETELAH schema.sql dan rls_policies.sql
-- =========================================================

-- 1) Buat 2 bucket storage dengan batas ukuran & allowlist MIME type (blokir SVG/HTML!)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avatars',
  'avatars',
  true,
  2097152, -- 2 MB
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update set
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'bukti-pengeluaran',
  'bukti-pengeluaran',
  true,
  5242880, -- 5 MB
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf']
)
on conflict (id) do update set
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Policy baca publik untuk kedua bucket (upload selalu lewat Server Action tervalidasi)
-- Catatan: PostgreSQL tidak mendukung CREATE POLICY IF NOT EXISTS, jadi gunakan DROP POLICY IF EXISTS.
drop policy if exists "avatars_public_read" on storage.objects;
create policy "avatars_public_read" on storage.objects
  for select using (bucket_id = 'avatars');

drop policy if exists "bukti_public_read" on storage.objects;
create policy "bukti_public_read" on storage.objects
  for select using (bucket_id = 'bukti-pengeluaran');

-- =========================================================
-- 2) MEMBUAT ADMIN PERTAMA
-- Langkah ini TIDAK bisa lewat SQL murni (password perlu di-hash oleh Supabase Auth).
-- Ikuti langkah berikut di SUPABASE DASHBOARD:
--
--   a. Buka menu "Authentication" > "Users" > "Add user" > "Create new user"
--      - Email   : admin@kaskitax7.internal   (boleh ganti, tapi harus sama formatnya
--                  dengan NEXT_PUBLIC_AUTH_EMAIL_DOMAIN di .env.local)
--      - Password: buat password kuat, catat baik-baik
--      - Centang "Auto Confirm User"
--   b. Setelah user dibuat, SALIN "User UID"-nya (format uuid)
--   c. Jalankan query di bawah ini, GANTI 'PASTE-UID-DISINI' dengan UID yang disalin:
-- =========================================================

insert into public.profiles (id, username, nis, full_name, role, status)
values (
  'PASTE-UID-DISINI',
  'admin',          -- username ini yang dipakai login (sebelum @domain)
  '00000000',
  'Administrator Kelas',
  'admin',
  'aktif'
);
