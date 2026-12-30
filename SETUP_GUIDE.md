# Panduan Instalasi Lengkap — KAS KITA X-7
Ikuti urutan ini persis dari atas ke bawah. Semua gratis, tidak perlu kartu kredit.

## BAGIAN 1 — Buat Project Supabase (Database + Auth + Storage)

1. Buka https://supabase.com → **Start your project** → login/daftar dengan GitHub.
2. Klik **New Project**.
   - Name: `kas-kita-x7`
   - Database Password: buat password kuat, **simpan di tempat aman**
   - Region: pilih **Southeast Asia (Singapore)** biar lebih cepat dari Indonesia
3. Tunggu ~2 menit sampai project selesai dibuat.
4. Di sidebar kiri, buka **SQL Editor** → **New query**.
5. Buka file `supabase/schema.sql` dari folder proyek ini, **copy semua isinya**, paste ke SQL editor, klik **Run**.
6. Buat query baru lagi, lakukan hal yang sama untuk `supabase/rls_policies.sql` → **Run**.
7. Buat query baru lagi untuk bagian **bucket storage** di `supabase/seed.sql` (dua `insert into storage.buckets...` dan dua `create policy` paling atas saja dulu) → **Run**.
8. Buat admin pertama:
   - Buka menu **Authentication → Users → Add user → Create new user**
   - Email: `admin@kaskitax7.internal`
   - Password: buat password kuat, catat
   - **Centang "Auto Confirm User"**, lalu klik Create user
   - Salin **User UID** user yang baru dibuat (klik user tersebut untuk melihat UID lengkap)
9. Kembali ke **SQL Editor**, jalankan bagian terakhir `seed.sql` (bagian `insert into public.profiles...`), ganti `'PASTE-UID-DISINI'` dengan UID yang kamu salin tadi → **Run**.
10. Buka **Project Settings (ikon gerigi) → API**. Catat 3 nilai ini, akan dipakai di langkah 3:
    - **Project URL**
    - **anon public** key
    - **service_role** key (klik "Reveal") — **JANGAN disebar ke siapa pun**

## BAGIAN 2 — Siapkan Kode di Komputer (lewat Git Bash)

Buka **Git Bash**, lalu jalankan baris-baris ini satu per satu:

```bash
# 1. Masuk ke folder tempat kamu menyimpan proyek, misal Documents
cd ~/Documents

# 2. Pindahkan/ekstrak folder kas-kita-x7 yang saya berikan ke sini, lalu masuk ke dalamnya
cd kas-kita-x7

# 3. Install semua dependency (butuh koneksi internet, sekali saja)
npm install

# 4. Salin file contoh environment variable jadi file asli
cp .env.local.example .env.local
```

5. Buka file `.env.local` dengan text editor (Notepad/VS Code), isi 3 nilai yang kamu catat di Bagian 1 langkah 10:
```
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=xxxxxxxxxxxxxxxxxxxx
SUPABASE_SERVICE_ROLE_KEY=xxxxxxxxxxxxxxxxxxxxxxxxx
```
Biarkan `NEXT_PUBLIC_AUTH_EMAIL_DOMAIN` tetap `kaskitax7.internal` (atau ganti, tapi harus sama dengan email admin di Bagian 1 langkah 8).

6. Jalankan di komputer sendiri dulu untuk mengetes (opsional tapi disarankan):
```bash
npm run dev
```
Buka browser ke `http://localhost:3000`, coba login dengan username `admin` dan password yang kamu buat di Bagian 1 langkah 8.

> Jika ada error saat `npm run dev`, baca pesan errornya baik-baik — biasanya karena `.env.local` belum terisi benar, atau lupa menjalankan salah satu file SQL di Bagian 1.

## BAGIAN 3 — Push ke GitHub (supaya bisa di-deploy Vercel)

```bash
git init
git add .
git commit -m "Initial commit - KAS KITA X-7"
```

Buat repository baru di https://github.com/new (jangan centang "Add README"), lalu:

```bash
git remote add origin https://github.com/USERNAME-GITHUB-KAMU/kas-kita-x7.git
git branch -M main
git push -u origin main
```

## BAGIAN 4 — Deploy ke Vercel (Gratis)

1. Buka https://vercel.com → login/daftar dengan GitHub.
2. Klik **Add New → Project**, pilih repo `kas-kita-x7` yang baru kamu push.
3. Di bagian **Environment Variables**, tambahkan 4 variabel yang sama persis dengan isi `.env.local` kamu:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `NEXT_PUBLIC_AUTH_EMAIL_DOMAIN`
4. Klik **Deploy**. Tunggu 1-3 menit.
5. Setelah selesai, Vercel memberi URL seperti `kas-kita-x7.vercel.app` — ini link yang dibagikan ke teman sekelas.

## BAGIAN 5 — Menambahkan Member/Siswa

1. Login sebagai admin di web yang sudah live.
2. Buka menu **Member → Tambah Member Baru**.
3. Isi nama lengkap, NIS, **username** (ini yang dipakai siswa untuk login, bukan email), password awal, pilih role (`Anggota` untuk siswa biasa, `Bendahara` untuk pengurus kas), dan foto (opsional).
4. Beritahu siswa username & password awal mereka secara pribadi — mereka bisa ganti password sendiri lewat menu **Profil** setelah login pertama kali.

## Setiap Kali Ada Update Kode
```bash
git add .
git commit -m "update fitur xxx"
git push
```
Vercel otomatis build & deploy ulang setiap kali kamu push ke branch `main`.

## Troubleshooting Umum
- **"Username atau password salah" padahal sudah benar** → cek lagi domain di `NEXT_PUBLIC_AUTH_EMAIL_DOMAIN` sama persis di Supabase & di Vercel env variables.
- **Foto tidak muncul setelah upload** → pastikan Bagian 1 langkah 7 (buat bucket storage) sudah dijalankan.
- **Error "new row violates row-level security policy"** → berarti ada file SQL di Bagian 1 yang belum dijalankan atau gagal; jalankan ulang `rls_policies.sql`.
