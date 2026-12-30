import tkinter as tk
from tkinter import messagebox, ttk
import sqlite3
# Connect to SQLite database. It will be created if it doesn't exist.
conn = sqlite3.connect('mydatabase.db')
# Create a cursor object
c = conn.cursor()

# Create table
c.execute('''  
          CREATE TABLE IF NOT EXISTS users
          (id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          email TEXT NOT NULL UNIQUE,
          password TEXT NOT NULL
          )''')
# Commit the changes
conn.commit()

class KasirModern:
    def __init__(self, root):
        self.root = root
        self.root.title("Kasir Modern dan Unik")
        self.root.geometry("500x500")

        self.conn = sqlite3.connect("kasir_modern.db")
        self.c = self.conn.cursor()
        self.c.execute("""CREATE TABLE IF NOT EXISTS transaksi (
                            id INTEGER PRIMARY KEY,
                            item TEXT,
                            harga INTEGER,
                            jumlah INTEGER,
                            total INTEGER
                        )""")
        self.conn.commit()

        self.style = ttk.Style()
        self.style.configure("TLabel", font=("Helvetica", 12))
        self.style.configure("TButton", font=("Helvetica", 12))
        self.style.configure("TEntry", font=("Helvetica", 12))

        self.label_item = ttk.Label(root, text="Item:")
        self.label_item.pack(pady=5)
        self.entry_item = ttk.Entry(root)
        self.entry_item.pack(pady=5)

        self.label_harga = ttk.Label(root, text="Harga:")
        self.label_harga.pack(pady=5)
        self.entry_harga = ttk.Entry(root)
        self.entry_harga.pack(pady=5)

        self.label_jumlah = ttk.Label(root, text="Jumlah:")
        self.label_jumlah.pack(pady=5)
        self.entry_jumlah = ttk.Entry(root)
        self.entry_jumlah.pack(pady=5)

        self.button_tambah = ttk.Button(root, text="Tambah", command=self.tambah_transaksi)
        self.button_tambah.pack(pady=10)

        self.button_lihat = ttk.Button(root, text="Lihat Transaksi", command=self.lihat_transaksi)
        self.button_lihat.pack(pady=10)

        self.tree = ttk.Treeview(root, columns=("ID", "Item", "Harga", "Jumlah", "Total"), show="headings")
        self.tree.heading("ID", text="ID")
        self.tree.heading("Item", text="Item")
        self.tree.heading("Harga", text="Harga")
        self.tree.heading("Jumlah", text="Jumlah")
        self.tree.heading("Total", text="Total")
        self.tree.pack(pady=10)

    def tambah_transaksi(self):
        item = self.entry_item.get()
        harga = int(self.entry_harga.get())
        jumlah = int(self.entry_jumlah.get())
        total = harga * jumlah

        self.c.execute("INSERT INTO transaksi (item, harga, jumlah, total) VALUES (?, ?, ?, ?)",
                       (item, harga, jumlah, total))
        self.conn.commit()

        messagebox.showinfo("Info", "Transaksi berhasil ditambahkan!")
        self.entry_item.delete(0, tk.END)
        self.entry_harga.delete(0, tk.END)
        self.entry_jumlah.delete(0, tk.END)

    def lihat_transaksi(self):
        for row in self.tree.get_children():
            self.tree.delete(row)
        self.c.execute("SELECT * FROM transaksi")
        transaksi = self.c.fetchall()
        for t in transaksi:
            self.tree.insert("", tk.END, values=t)

if __name__ == "__main__":
    root = tk.Tk()
    app = KasirModern(root)
    root.mainloop()
