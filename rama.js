// ==========================================
// KONFIGURASI UTAMA SPOTESHA
// ==========================================
const ADMIN_SECRET_CODE = "SPOTESHA2026"; // Kode rahasia untuk masuk ke panel Admin
const STORAGE_KEY = "spotesha_attendance_records_v1";

// Daftar Lomba Otomatis Berdasarkan Hari (0 = Minggu, 1 = Senin, ..., 6 = Sabtu)
const JADWAL_LOMBA = {
    "Senin": [
        { nama: "Futsal Putra", waktu: "08.00 - 12.00 WIB", ikon: "fa-futbol" },
        { nama: "Solo Vocal", waktu: "09.00 - 13.00 WIB", ikon: "fa-microphone-lines" },
        { nama: "Catur Kilat", waktu: "10.00 - 14.00 WIB", ikon: "fa-chess" }
    ],
    "Selasa": [
        { nama: "Basket 3x3", waktu: "08.00 - 12.00 WIB", ikon: "fa-basketball" },
        { nama: "E-Sport Mobile Legends", waktu: "09.00 - 15.00 WIB", ikon: "fa-gamepad" },
        { nama: "Desain Poster Digital", waktu: "08.30 - 11.30 WIB", ikon: "fa-palette" }
    ],
    "Rabu": [
        { nama: "Bulu Tangkis Ganda", waktu: "08.00 - 13.00 WIB", ikon: "fa-table-tennis-paddle-ball" },
        { nama: "Cerdas Cermat Umum", waktu: "09.00 - 12.00 WIB", ikon: "fa-brain" },
        { nama: "Fotografi On The Spot", waktu: "08.00 - 14.00 WIB", ikon: "fa-camera" }
    ],
    "Kamis": [
        { nama: "Voli Campuran", waktu: "08.00 - 13.00 WIB", ikon: "fa-volleyball" },
        { nama: "Story Telling (English)", waktu: "09.00 - 12.00 WIB", ikon: "fa-book-open" },
        { nama: "Akustik Band", waktu: "10.00 - 15.00 WIB", ikon: "fa-guitar" }
    ],
    "Jumat": [
        { nama: "Estafet Lari & Tradisional", waktu: "07.30 - 10.30 WIB", ikon: "fa-person-running" },
        { nama: "Kaligrafi & Lukis", waktu: "08.00 - 11.00 WIB", ikon: "fa-paintbrush" }
    ],
    "Sabtu": [
        { nama: "Grand Final Futsal & Basket", waktu: "08.00 - 14.00 WIB", ikon: "fa-trophy" },
        { nama: "Modern Dance / Tari Kreasi", waktu: "10.00 - 14.00 WIB", ikon: "fa-music" },
        { nama: "Cosplay & Fashion Show", waktu: "13.00 - 16.00 WIB", ikon: "fa-masks-theater" }
    ],
    "Minggu": [
        { nama: "Fun Run & Senam Bersama", waktu: "06.30 - 09.30 WIB", ikon: "fa-medal" },
        { nama: "E-Sport Exhibition", waktu: "10.00 - 14.00 WIB", ikon: "fa-headset" }
    ]
};

// ==========================================
// INISIALISASI KALENDER & DATA SAAT HALAMAN DIMUAT
// ==========================================
let currentDayName = "";
let currentFullDate = "";

document.addEventListener("DOMContentLoaded", () => {
    initAutoCalendar();
    populateKelasOptions();
    renderLombaByToday();
    setupEventListeners();
});

// 1. Kalender Otomatis
function initAutoCalendar() {
    const now = new Date();
    const daysIndo = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
    const monthsIndo = [
        "Januari", "Februari", "Maret", "April", "Mei", "Juni",
        "Juli", "Agustus", "September", "Oktober", "November", "Desember"
    ];

    currentDayName = daysIndo[now.getDay()];
    const tanggal = now.getDate();
    const bulan = monthsIndo[now.getMonth()];
    const tahun = now.getFullYear();

    currentFullDate = `${tanggal} ${bulan} ${tahun}`;

    // Update UI Kalender
    document.getElementById("liveDayBadge").textContent = `Hari ${currentDayName}`;
    document.getElementById("liveDateText").textContent = currentFullDate;
    document.getElementById("formDayName").textContent = `Hari ${currentDayName}`;
    document.getElementById("adminDayDisplay").textContent = currentDayName;
}

// 2. Generate Pilihan Kelas: X1-X10, XI-1-XI10, XII1-XII10
function populateKelasOptions() {
    const kelasSelect = document.getElementById("kelasSelect");

    // Kelompok Kelas X (X1 - X10)
    const groupX = document.createElement("optgroup");
    groupX.label = "Kelas X (X1 - X10)";
    for (let i = 1; i <= 10; i++) {
        const opt = document.createElement("option");
        opt.value = `X${i}`;
        opt.textContent = `X${i}`;
        groupX.appendChild(opt);
    }
    kelasSelect.appendChild(groupX);

    // Kelompok Kelas XI (XI-1 - XI10)
    const groupXI = document.createElement("optgroup");
    groupXI.label = "Kelas XI (XI-1 - XI10)";
    for (let i = 1; i <= 10; i++) {
        const opt = document.createElement("option");
        const label = i === 1 ? "XI-1" : `XI${i}`;
        opt.value = label;
        opt.textContent = label;
        groupXI.appendChild(opt);
    }
    kelasSelect.appendChild(groupXI);

    // Kelompok Kelas XII (XII1 - XII10)
    const groupXII = document.createElement("optgroup");
    groupXII.label = "Kelas XII (XII1 - XII10)";
    for (let i = 1; i <= 10; i++) {
        const opt = document.createElement("option");
        opt.value = `XII${i}`;
        opt.textContent = `XII${i}`;
        groupXII.appendChild(opt);
    }
    kelasSelect.appendChild(groupXII);
}

// 3. Render Pilihan Lomba Otomatis Sesuai Hari Ini (Hanya 1 Pilihan / Radio)
function renderLombaByToday() {
    const container = document.getElementById("lombaContainer");
    container.innerHTML = "";

    const daftarLombaHariIni = JADWAL_LOMBA[currentDayName] || [];
    document.getElementById("activeLombaCount").textContent = daftarLombaHariIni.length;

    if (daftarLombaHariIni.length === 0) {
        container.innerHTML = `<p class="helper-text">Tidak ada jadwal lomba untuk hari ${currentDayName}.</p>`;
        return;
    }

    daftarLombaHariIni.forEach((lomba, index) => {
        const label = document.createElement("label");
        label.className = "lomba-option";
        label.innerHTML = `
            <input type="radio" name="pilihanLomba" value="${lomba.nama}" required>
            <div class="lomba-card">
                <div class="lomba-icon">
                    <i class="fa-solid ${lomba.ikon}"></i>
                </div>
                <span class="lomba-title">${lomba.nama}</span>
                <span class="lomba-time"><i class="fa-regular fa-clock"></i> ${lomba.waktu}</span>
            </div>
        `;
        container.appendChild(label);
    });
}

// ==========================================
// MANAJEMEN DATA & VALIDASI ANTI-DOUBLE
// ==========================================
function getRecords() {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
}

function saveRecords(records) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
}

function setupEventListeners() {
    // Tutup Modal Sambutan
    const welcomeModal = document.getElementById("welcomeModal");
    document.getElementById("closeWelcomeBtn").addEventListener("click", () => {
        welcomeModal.classList.remove("active");
    });

    // Submit Form Absensi
    const form = document.getElementById("attendanceForm");
    form.addEventListener("submit", (e) => {
        e.preventDefault();

        const kelas = document.getElementById("kelasSelect").value;
        const nama = document.getElementById("namaInput").value.trim();
        const lombaRadio = document.querySelector('input[name="pilihanLomba"]:checked');

        if (!kelas || !nama || !lombaRadio) {
            alert("Harap lengkapi kelas, nama lengkap, dan pilih 1 lomba!");
            return;
        }

        const lomba = lombaRadio.value;
        const records = getRecords();

        // Validasi Anti-Double: Cek apakah nama & kelas yang sama sudah absen hari ini
        const isDuplicate = records.some(
            (item) =>
                item.nama.toLowerCase() === nama.toLowerCase() &&
                item.kelas === kelas &&
                item.tanggal === currentFullDate
        );

        if (isDuplicate) {
            alert(`Maaf ${nama} (${kelas}), kamu sudah mengisi absensi hari ini! Tidak diperbolehkan memilih lomba ganda.`);
            return;
        }

        // Simpan Data Baru
        const now = new Date();
        const jam = now.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });

        const newRecord = {
            id: Date.now(),
            hari: currentDayName,
            tanggal: currentFullDate,
            waktu: `${jam} WIB`,
            kelas: kelas,
            nama: nama,
            lomba: lomba
        };

        records.unshift(newRecord); // Masukkan ke urutan paling atas
        saveRecords(records);

        // Tampilkan Pesan Sukses
        form.classList.add("hidden");
        const successBox = document.getElementById("successBox");
        document.getElementById("successDetail").innerHTML = `
            Terima kasih <strong>${nama}</strong> dari kelas <strong>${kelas}</strong>.<br>
            Kamu terdaftar pada cabang lomba <strong>${lomba}</strong> (${currentDayName}, ${currentFullDate}).
        `;
        successBox.classList.remove("hidden");
    });

    // Tombol Isi untuk Peserta Lain
    document.getElementById("resetFormBtn").addEventListener("click", () => {
        form.reset();
        document.getElementById("successBox").classList.add("hidden");
        form.classList.remove("hidden");
    });

    // ==========================================
    // FITUR ADMIN
    // ==========================================
    const adminLoginModal = document.getElementById("adminLoginModal");
    const adminCodeInput = document.getElementById("adminCodeInput");
    const adminErrorMsg = document.getElementById("adminErrorMsg");

    // Buka Modal Login Admin
    document.getElementById("openAdminBtn").addEventListener("click", () => {
        adminErrorMsg.textContent = "";
        adminCodeInput.value = "";
        adminLoginModal.classList.add("active");
        setTimeout(() => adminCodeInput.focus(), 200);
    });

    // Tutup Modal Login Admin
    document.getElementById("closeAdminLogin").addEventListener("click", () => {
        adminLoginModal.classList.remove("active");
    });

    // Verifikasi Kode Admin
    document.getElementById("submitAdminLogin").addEventListener("click", verifyAdmin);
    adminCodeInput.addEventListener("keypress", (e) => {
        if (e.key === "Enter") verifyAdmin();
    });

    function verifyAdmin() {
        const inputCode = adminCodeInput.value.trim();
        if (inputCode === ADMIN_SECRET_CODE) {
            adminLoginModal.classList.remove("active");
            document.getElementById("participantSection").classList.add("hidden");
            document.getElementById("adminSection").classList.remove("hidden");
            renderAdminTable();
        } else {
            adminErrorMsg.textContent = "Kode Admin salah! Silakan coba lagi.";
        }
    }

    // Keluar dari Mode Admin
    document.getElementById("logoutAdminBtn").addEventListener("click", () => {
        document.getElementById("adminSection").classList.add("hidden");
        document.getElementById("participantSection").classList.remove("hidden");
    });

    // Pencarian & Filter di Panel Admin
    document.getElementById("searchAdminInput").addEventListener("input", renderAdminTable);
    document.getElementById("filterHariAdmin").addEventListener("change", renderAdminTable);

    // Reset Semua Data
    document.getElementById("clearAllDataBtn").addEventListener("click", () => {
        if (confirm("Yakin ingin menghapus SEMUA data absensi peserta? Tindakan ini tidak dapat dibatalkan.")) {
            localStorage.removeItem(STORAGE_KEY);
            renderAdminTable();
        }
    });

    // Ekspor ke CSV / Excel
    document.getElementById("exportCsvBtn").addEventListener("click", exportToCSV);
}

// Render Tabel Admin
function renderAdminTable() {
    const records = getRecords();
    const tbody = document.getElementById("adminTableBody");
    const keyword = document.getElementById("searchAdminInput").value.toLowerCase();
    const filterHari = document.getElementById("filterHariAdmin").value;

    document.getElementById("totalPesertaCount").textContent = records.length;

    const filtered = records.filter((item) => {
        const matchKeyword =
            item.nama.toLowerCase().includes(keyword) ||
            item.kelas.toLowerCase().includes(keyword) ||
            item.lomba.toLowerCase().includes(keyword);
        const matchHari = filterHari === "ALL" || item.hari === filterHari;
        return matchKeyword && matchHari;
    });

    tbody.innerHTML = "";

    if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:#64748b; padding:24px;">Belum ada data absensi yang sesuai.</td></tr>`;
        return;
    }

    filtered.forEach((item, index) => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td>${index + 1}</td>
            <td><strong>${item.hari}</strong>, ${item.tanggal}<br><small style="color:#64748b">${item.waktu}</small></td>
            <td><span class="day-badge">${item.kelas}</span></td>
            <td><strong>${item.nama}</strong></td>
            <td>${item.lomba}</td>
            <td>
                <button class="btn-del-row" onclick="deleteSingleRecord(${item.id})" title="Hapus Baris">
                    <i class="fa-solid fa-trash-can"></i>
                </button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

// Hapus 1 Baris Data oleh Admin
window.deleteSingleRecord = function (id) {
    if (confirm("Hapus data peserta ini?")) {
        const updated = getRecords().filter((item) => item.id !== id);
        saveRecords(updated);
        renderAdminTable();
    }
};

// Unduh CSV untuk Panitia
function exportToCSV() {
    const records = getRecords();
    if (records.length === 0) {
        alert("Belum ada data untuk diunduh.");
        return;
    }

    let csvContent = "No,Hari,Tanggal,Waktu,Kelas,Nama Peserta,Cabang Lomba\n";
    records.forEach((row, idx) => {
        csvContent += `${idx + 1},"${row.hari}","${row.tanggal}","${row.waktu}","${row.kelas}","${row.nama}","${row.lomba}"\n`;
    });

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Absensi_SPOTESHA_${currentDayName}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}