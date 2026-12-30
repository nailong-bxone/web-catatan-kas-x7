import sqlite3

# Koneksi ke database
conn = sqlite3.connect('perpustakaan.db')
cursor = conn.cursor()

# Buat tabel anggota
cursor.execute('''
    CREATE TABLE IF NOT EXISTS anggota (
        id INTEGER PRIMARY KEY,
        nama TEXT NOT NULL,
        alamat TEXT NOT NULL,
        kontak TEXT NOT NULL
    )
''')

# Buat tabel buku
cursor.execute('''
    CREATE TABLE IF NOT EXISTS buku (
        id INTEGER PRIMARY KEY,
        judul TEXT NOT NULL,
        pengarang TEXT NOT NULL,
        tahun_terbit INTEGER NOT NULL
    )
''')

# Buat tabel peminjaman
cursor.execute('''
    CREATE TABLE IF NOT EXISTS peminjaman (
        id INTEGER PRIMARY KEY,
        id_anggota INTEGER NOT NULL,
        id_buku INTEGER NOT NULL,
        tanggal_peminjaman DATE NOT NULL,
        tanggal_pengembalian DATE NOT NULL,
        FOREIGN KEY (id_anggota) REFERENCES anggota (id),
        FOREIGN KEY (id_buku) REFERENCES buku (id)
    )
''')

# Fungsi untuk mendaftarkan anggota
def daftar_anggota():
    nama = input('Masukkan nama: ')
    alamat = input('Masukkan alamat: ')
    kontak = input('Masukkan kontak: ')
    cursor.execute('INSERT INTO anggota (nama, alamat, kontak) VALUES (?, ?, ?)', (nama, alamat, kontak))
    conn.commit()
    print('Anggota berhasil didaftarkan!')

# Fungsi untuk mendaftarkan buku
def daftar_buku():
    judul = input('Masukkan judul: ')
    pengarang = input('Masukkan pengarang: ')
    tahun_terbit = int(input('Masukkan tahun terbit: '))
    cursor.execute('INSERT INTO buku (judul, pengarang, tahun_terbit) VALUES (?, ?, ?)', (judul, pengarang, tahun_terbit))
    conn.commit()
    print('Buku berhasil didaftarkan!')

# Fungsi untuk meminjamkan buku
def pinjam_buku():
    id_anggota = int(input('Masukkan ID anggota: '))
    id_buku = int(input('Masukkan ID buku: '))
    tanggal_peminjaman = input('Masukkan tanggal peminjaman: ')
    tanggal_pengembalian = input('Masukkan tanggal pengembalian: ')
    cursor.execute('INSERT INTO peminjaman (id_anggota, id_buku, tanggal_peminjaman, tanggal_pengembalian) VALUES (?, ?, ?, ?)', (id_anggota, id_buku, tanggal_peminjaman, tanggal_pengembalian))
    conn.commit()
    print('Buku berhasil dipinjamkan!')

# Fungsi untuk mengembalikan buku
def kembalikan_buku():
    id_peminjaman = int(input('Masukkan ID peminjaman: '))
    cursor.execute('UPDATE peminjaman SET tanggal_pengembalian = ? WHERE id = ?', (input('Masukkan tanggal pengembalian: '), id_peminjaman))
    conn.commit()
    print('Buku berhasil dikembalikan!')

# Fungsi untuk menampilkan laporan
def laporan():
    print('Laporan Peminjaman Buku:')
    cursor.execute('SELECT * FROM peminjaman')
    for row in cursor.fetchall():
        print(row)
    print('Laporan Pengembalian Buku:')
    cursor.execute('SELECT * FROM peminjaman WHERE tanggal_pengembalian IS NOT NULL')
    for row in cursor.fetchall():
        print(row)
    print('Laporan Data Anggota:')
    cursor.execute('SELECT * FROM anggota')
    for row in cursor.fetchall():
        print(row)