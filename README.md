# KAS KITA X-7
**"Kepercayaan Anda Adalah Prioritas Kami"**

Aplikasi web manajemen kas kelas berbasis **Next.js 14 (App Router)**, **Supabase** (database + auth + storage), dan **Vercel** (hosting) — semuanya di tier **gratis**.

## Stack & Kenapa Dipilih
| Bagian | Teknologi | Alasan |
|---|---|---|
| Frontend + Backend | **Next.js 14** (App Router, Server Actions) | Satu framework untuk UI & logic backend (tidak perlu server Express terpisah), gratis di-hosting di Vercel |
| Database | **Supabase (Postgres)** | Postgres asli + Row Level Security (RLS) bawaan untuk kontrol akses per-role di level database, bukan cuma di frontend |
| Autentikasi | **Supabase Auth** | Sistem login teruji, password di-hash otomatis, mendukung reset password lewat admin |
| File storage (foto profil, bukti nota) | **Supabase Storage** | Terintegrasi langsung dengan Postgres & RLS |
| Hosting | **Vercel** | Auto-deploy dari GitHub, gratis untuk proyek non-komersial skala kecil |

**Kenapa ini "anti hack" dibanding sistem custom:** Supabase Auth menangani hashing password (bcrypt) dan sesi dengan standar industri — kamu tidak perlu (dan sebaiknya tidak) bikin sistem password sendiri. Row Level Security memastikan **meskipun ada bug di frontend**, seorang Anggota tetap tidak bisa menghapus data lewat request API langsung, karena aturan aksesnya ditegakkan di database, bukan cuma disembunyikan di UI.

## Struktur Folder
```
kas-kita-x7/
├── app/
│   ├── login/                  # Halaman & logic login
│   └── (dashboard)/            # Semua halaman setelah login (dilindungi middleware)
│       ├── dashboard/          # Dashboard utama (beda tampilan admin/bendahara/anggota)
│       ├── member/             # Manajemen member
│       ├── iuran/              # Matrix pembayaran kas
│       ├── pemasukan/          # Pencatatan pemasukan
│       ├── pengeluaran/        # Pencatatan & approval pengeluaran
│       ├── pesan/              # Kirim pesan & pengumuman (admin/bendahara)
│       ├── profil/             # Profil pribadi + pesan masuk
│       ├── audit-log/          # Riwayat aktivitas (admin/bendahara)
│       └── trash/              # Data terhapus, bisa dipulihkan (admin)
├── lib/                        # Koneksi Supabase, helper auth, util
├── components/                 # Sidebar, Topbar, Chart, dll
├── supabase/                   # File SQL: schema, RLS, seed
└── public/                     # manifest.json + ikon PWA
```

## Hak Akses Ringkas
| Fitur | Admin | Bendahara | Anggota |
|---|:---:|:---:|:---:|
| Lihat dashboard, iuran, transaksi | ✅ | ✅ | ✅ (read-only) |
| Tambah/edit pemasukan & pengeluaran | ✅ | ✅ | ❌ |
| **Hapus** pemasukan/pengeluaran/member | ✅ | ❌ | ❌ |
| Approve pengeluaran besar | ✅ | ✅ | ❌ |
| Tambah/nonaktifkan/reset password member | ✅ | ❌ | ❌ |
| Kirim pesan & pengumuman | ✅ | ✅ | ❌ (hanya terima) |
| Reset saldo dashboard | ✅ | ❌ | ❌ |
| Lihat audit log | ✅ | ✅ | ❌ |

Lihat **SETUP_GUIDE.md** untuk instalasi lengkap, dan **PENTEST_GUIDE.md** untuk panduan uji keamanan.
