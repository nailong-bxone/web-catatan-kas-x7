import sqlite3

# Membuat database baru atau mengakses yang sudah ada
conn = sqlite3.connect('database.db')
cursor = conn.cursor()

# Membuat tabel untuk menyimpan data pengguna
cursor.execute('''
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    message TEXT NOT NULL
)
''')

# Menambahkan contoh data
cursor.execute('''
INSERT INTO users (name, email, message)
VALUES ('John Doe', 'johndoe@example.com', 'Hello, I love your website!')
''')

# Menyimpan perubahan dan menutup koneksi
conn.commit()
conn.close()
