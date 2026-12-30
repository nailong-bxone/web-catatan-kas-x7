// Konfigurasi Supabase Anda
const SUPABASE_URL = "https://xphrgjjkhfbjkczuihui.supabase.co";
const SUPABASE_KEY = "sb_publishable_09d0XNZXwYTn85pjkgRtNw_dlrmRp0C";
const _supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

let currentUser = JSON.parse(localStorage.getItem('current_logged_user')) || null;

// Fungsi membuat/mengambil ID Unik HP di browser lokal
function getOrCreateDeviceId() {
    let deviceId = localStorage.getItem('app_device_id');
    if (!deviceId) {
        deviceId = 'DEV-' + Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
        localStorage.setItem('app_device_id', deviceId);
    }
    return deviceId;
}

function switchLoginRole(role) {
    document.getElementById('loginRoleInput').value = role;
    ['user', 'bendahara', 'admin'].forEach(r => {
        const btn = document.getElementById('tab' + r.charAt(0).toUpperCase() + r.slice(1) + 'Btn');
        if(r === role) {
            btn.className = "py-2 font-semibold rounded-lg bg-white text-pastel-darkpink shadow-sm transition";
        } else {
            btn.className = "py-2 font-semibold rounded-lg text-gray-500 transition";
        }
    });
}

async function handleLogin(e) {
    e.preventDefault();
    const role = document.getElementById('loginRoleInput').value;
    const u = document.getElementById('loginUsername').value.trim();
    const p = document.getElementById('loginPassword').value.trim();
    const currentDeviceId = getOrCreateDeviceId();

    try {
        let { data: profiles, error } = await _supabase
            .from('profiles')
            .select('*')
            .eq('username', u);

        if (error) {
            console.error("Supabase Error:", error);
            alert("Terjadi kesalahan koneksi database.");
            return;
        }

        if (!profiles || profiles.length === 0) {
            alert("Username '" + u + "' tidak ditemukan!");
            return;
        }

        let userAcc = profiles[0];

        if (userAcc.role !== role) {
            alert("Akun ini terdaftar sebagai " + userAcc.role.toUpperCase() + ", bukan " + role.toUpperCase() + ". Silakan pilih tab login yang sesuai!");
            return;
        }

        if (userAcc.status === 'Non-Aktif') {
            alert("Akun Anda telah dinonaktifkan oleh Administrator.");
            return;
        }

        if (userAcc.password && userAcc.password !== p) {
            alert("Password yang Anda masukkan salah!");
            return;
        }

        // Cek Pembatasan 1 HP = 1 Akun (Device Binding) khusus user & bendahara
        if (role === 'user' || role === 'bendahara') {
            if (!userAcc.device_id) {
                await _supabase
                    .from('profiles')
                    .update({ device_id: currentDeviceId })
                    .eq('username', u);
                
                userAcc.device_id = currentDeviceId;
                alert("HP ini berhasil didaftarkan sebagai HP resmi untuk akun " + u + "!");
            } 
            else if (userAcc.device_id !== currentDeviceId) {
                alert("GAGAL LOGIN! Akun ini telah terikat pada HP lain. Anda hanya bisa login menggunakan HP terdaftar Anda sendiri.");
                return;
            }
        }

        currentUser = userAcc;
        localStorage.setItem('current_logged_user', JSON.stringify(currentUser));
        checkAuthSession();
        alert("Selamat datang, " + userAcc.name + "!");

    } catch (err) {
        console.error("System Error:", err);
        alert("Gagal melakukan proses login.");
    }
}

function logout() {
    localStorage.removeItem('current_logged_user');
    currentUser = null;
    checkAuthSession();
}
    
function checkAuthSession() {
    if (currentUser) {
        document.getElementById('loginPage').classList.add('hide');
        document.getElementById('mainApp').classList.remove('hide');
        setupRoleUI();
        renderAllData();
    } else {
        document.getElementById('loginPage').classList.remove('hide');
        document.getElementById('mainApp').classList.add('hide');
        document.getElementById('loginForm').reset();
    }
}

function setupRoleUI() {
    const role = currentUser.role;
    document.getElementById('headerTitle').innerText = currentUser.name;
    document.getElementById('profilName').innerText = currentUser.name;
    document.getElementById('profilUsername').innerText = "@" + currentUser.username;

    const avatarHtml = currentUser.avatar ? `<img src="${currentUser.avatar}" class="w-full h-full object-cover">` : `<i class="fa-solid fa-cat"></i>`;
    document.getElementById('headerAvatar').innerHTML = avatarHtml;
    document.getElementById('profilAvatarContainer').innerHTML = currentUser.avatar ? `<img src="${currentUser.avatar}" class="w-full h-full object-cover">` : `<i class="fa-solid fa-user-circle"></i>`;

    const dashTitle = document.getElementById('dashTitleText');
    const resetBtn = document.getElementById('adminResetContainer');
    
    if (role === 'admin') {
        document.getElementById('headerRoleBadge').innerText = "ADMINISTRATOR";
        document.getElementById('profilRoleBadge').innerText = "ADMINISTRATOR";
        dashTitle.innerText = "Dashboard Administrator";
        resetBtn.classList.remove('hide');
        document.getElementById('btnAddMember').classList.remove('hide');
        document.getElementById('btnAddBendahara').classList.remove('hide');
        document.getElementById('adminNominalCard').classList.remove('hide');
        document.getElementById('btnAddPemasukan').classList.remove('hide');
        document.getElementById('btnAddPengeluaran').classList.remove('hide');
        document.getElementById('thAksiMember').classList.remove('hide');
        document.getElementById('thAksiPemasukan').classList.remove('hide');
        document.getElementById('thAksiPengeluaran').classList.remove('hide');
        document.getElementById('adminMessageCard').classList.remove('hide');
        document.getElementById('userMessageBox').classList.add('hide');
        populateTargetUsers();
    } else if (role === 'bendahara') {
        document.getElementById('headerRoleBadge').innerText = "BENDAHARA";
        document.getElementById('profilRoleBadge').innerText = "BENDAHARA";
        dashTitle.innerText = "Dashboard Bendahara";
        resetBtn.classList.add('hide');
        document.getElementById('btnAddMember').classList.add('hide');
        document.getElementById('btnAddBendahara').classList.add('hide');
        document.getElementById('adminNominalCard').classList.remove('hide');
        document.getElementById('btnAddPemasukan').classList.remove('hide');
        document.getElementById('btnAddPengeluaran').classList.remove('hide');
        document.getElementById('thAksiMember').classList.add('hide');
        document.getElementById('thAksiPemasukan').classList.add('hide');
        document.getElementById('thAksiPengeluaran').classList.add('hide');
        document.getElementById('adminMessageCard').classList.remove('hide');
        document.getElementById('userMessageBox').classList.add('hide');
        populateTargetUsers();
    } else {
        document.getElementById('headerRoleBadge').innerText = "USER";
        document.getElementById('profilRoleBadge').innerText = "USER";
        dashTitle.innerText = "Dashboard User";
        resetBtn.classList.add('hide');
        document.getElementById('btnAddMember').classList.add('hide');
        document.getElementById('btnAddBendahara').classList.add('hide');
        document.getElementById('adminNominalCard').classList.add('hide');
        document.getElementById('btnAddPemasukan').classList.add('hide');
        document.getElementById('btnAddPengeluaran').classList.add('hide');
        document.getElementById('thAksiMember').classList.add('hide');
        document.getElementById('thAksiPemasukan').classList.add('hide');
        document.getElementById('thAksiPengeluaran').classList.add('hide');
        document.getElementById('adminMessageCard').classList.add('hide');
        document.getElementById('userMessageBox').classList.remove('hide');
        loadUserMessage();
    }
}

function switchPage(pageId) {
    const pages = ['dashboard', 'member', 'iuran', 'pemasukan', 'pengeluaran', 'profil'];
    pages.forEach(p => {
        document.getElementById('page-' + p).classList.add('hide');
        document.getElementById('nav-' + p).className = "flex flex-col items-center text-gray-400 hover:text-pastel-darkpink transition";
    });
    document.getElementById('page-' + pageId).classList.remove('hide');
    document.getElementById('nav-' + pageId).className = "flex flex-col items-center text-pastel-darkpink transition";
}

function formatRupiah(val) {
    return "Rp " + Number(val).toLocaleString('id-ID');
}

async function renderAllData() {
    await renderDashboard();
    await renderMembers();
    await renderIuran();
    await renderPemasukan();
    await renderPengeluaran();
}

async function renderDashboard() {
    let { data: pemasukan } = await _supabase.from('pemasukan').select('*');
    let { data: pengeluaran } = await _supabase.from('pengeluaran').select('*');

    let totalMasuk = (pemasukan || []).reduce((sum, item) => sum + Number(item.nominal), 0);
    let totalKeluar = (pengeluaran || []).reduce((sum, item) => sum + Number(item.nominal), 0);
    let saldoAkhir = totalMasuk - totalKeluar;

    document.getElementById('dashSaldoAwal').innerText = formatRupiah(pemasukan?.[0]?.nominal || 0);
    document.getElementById('dashTotalSaldo').innerText = formatRupiah(totalMasuk);
    document.getElementById('dashTotalKeluar').innerText = formatRupiah(totalKeluar);
    document.getElementById('dashSaldoAkhir').innerText = formatRupiah(saldoAkhir);
}

async function resetAllSaldo() {
    if(confirm('Yakin ingin mereset seluruh saldo dan catatan kas menjadi 0?')) {
        await _supabase.from('pemasukan').delete().neq('id', '00000000-0000-0000-0000-000000000000');
        await _supabase.from('pengeluaran').delete().neq('id', '00000000-0000-0000-0000-000000000000');
        await _supabase.from('pemasukan').insert([{ ket: "Saldo Awal Reset", nominal: 0, date: "01/01/2026" }]);
        renderAllData();
        alert('Semua saldo berhasil direset!');
    }
}

async function renderMembers() {
    let { data: members } = await _supabase.from('profiles').select('*');
    let tbody = document.getElementById('memberTableBody');
    tbody.innerHTML = '';

    (members || []).forEach((m) => {
        let tr = document.createElement('tr');
        let avatarEl = m.avatar ? `<img src="${m.avatar}" class="w-8 h-8 rounded-full object-cover">` : `<div class="w-8 h-8 rounded-full bg-pastel-lightpink flex items-center justify-center text-pastel-darkpink"><i class="fa-solid fa-user"></i></div>`;
        let roleBadgeClass = m.role === 'admin' ? 'bg-purple-100 text-purple-600' : (m.role === 'bendahara' ? 'bg-indigo-100 text-indigo-600' : 'bg-pink-100 text-pink-600');
        
        let aksiBtn = '';
        if (currentUser.role === 'admin') {
            aksiBtn = `<td class="p-3 text-right flex gap-1 justify-end">
                <button onclick="toggleMemberStatus('${m.id}', '${m.status}')" class="text-[10px] text-pastel-darkpink underline font-semibold">Status</button>
                <button onclick="resetUserDevice('${m.username}')" class="text-[10px] text-blue-500 underline font-semibold" title="Reset HP">Reset HP</button>
                <button onclick="deleteMember('${m.id}')" class="text-[10px] text-red-500 underline font-semibold">Hapus</button>
            </td>`;
        } else {
            aksiBtn = `<td class="p-3 text-right"><span class="text-gray-300">-</span></td>`;
        }

        tr.innerHTML = `
            <td class="p-3 flex items-center gap-2">${avatarEl} <span class="font-bold text-gray-700">${m.member_id}</span></td>
            <td class="p-3">${m.name}<br><span class="text-[10px] text-gray-400">@${m.username}</span></td>
            <td class="p-3">
                <span class="px-2 py-0.5 rounded text-[10px] font-bold uppercase ${roleBadgeClass}">${m.role}</span><br>
                <span class="text-[10px] ${m.status === 'Aktif' ? 'text-emerald-600' : 'text-red-500'}">${m.status}</span>
            </td>
            ${aksiBtn}
        `;
        tbody.appendChild(tr);
    });
}

async function toggleMemberStatus(id, currentStatus) {
    let newStatus = currentStatus === 'Aktif' ? 'Non-Aktif' : 'Aktif';
    await _supabase.from('profiles').update({ status: newStatus }).eq('id', id);
    renderMembers();
}

async function resetUserDevice(username) {
    if (confirm("Reset ikatan HP untuk akun @" + username + "? User dapat mendaftarkan HP barunya pada login berikutnya.")) {
        await _supabase.from('profiles').update({ device_id: null }).eq('username', username);
        alert("HP terikat untuk @" + username + " berhasil direset!");
        renderMembers();
    }
}

async function deleteMember(id) {
    if(confirm('Hapus akun ini dari database?')) {
        await _supabase.from('profiles').delete().eq('id', id);
        renderMembers();
    }
}

async function renderIuran() {
    let { data: members } = await _supabase.from('profiles').select('*');
    let { data: iurans } = await _supabase.from('iuran').select('*');
    let tbody = document.getElementById('iuranTableBody');
    tbody.innerHTML = '';

    (members || []).filter(m => m.role === 'user').forEach((m) => {
        let tr = document.createElement('tr');
        let months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun'];
        let tdMonths = '';

        months.forEach(mo => {
            let found = (iurans || []).find(i => i.username === m.username && i.month === mo);
            let status = found ? found.status : 'belum';
            let icon = status === 'lunas' ? '✓' : '✕';
            let bg = status === 'lunas' ? 'bg-emerald-100 text-emerald-600' : 'bg-red-100 text-red-500';
            
            let canEdit = currentUser.role === 'admin' || currentUser.role === 'bendahara';
            let clickAction = canEdit ? `onclick="cycleIuran('${m.username}', '${mo}', '${status}')"` : '';
            tdMonths += `<td class="p-2 text-center"><button type="button" ${clickAction} class="w-6 h-6 rounded ${bg} font-bold text-xs inline-flex items-center justify-center cursor-pointer">${icon}</button></td>`;
        });

        tr.innerHTML = `<td class="p-2 font-medium">${m.name}</td>` + tdMonths;
        tbody.appendChild(tr);
    });
}

async function cycleIuran(username, month, currentStatus) {
    let newStatus = currentStatus === 'lunas' ? 'belum' : 'lunas';
    let { data: existing } = await _supabase.from('iuran').select('*').eq('username', username).eq('month', month);

    if (existing && existing.length > 0) {
        await _supabase.from('iuran').update({ status: newStatus }).eq('username', username).eq('month', month);
    } else {
        await _supabase.from('iuran').insert([{ username, month, status: newStatus }]);
    }
    renderIuran();
}

function saveIuranChanges() {
    alert('Perubahan status iuran tersimpan otomatis di database online!');
}

async function updateNominalIuran() {
    let val = document.getElementById('inputNominalIuran').value;
    await _supabase.from('settings').upsert({ key: 'nominal_iuran', value: val });
    alert('Nominal iuran diperbarui di database: ' + formatRupiah(val));
}

async function renderPemasukan() {
    let { data: pemasukan } = await _supabase.from('pemasukan').select('*');
    let tbody = document.getElementById('pemasukanTableBody');
    let thAksi = document.getElementById('thAksiPemasukan');
    tbody.innerHTML = '';

    let isAdmin = currentUser.role === 'admin';
    if(isAdmin) thAksi.classList.remove('hide');
    else thAksi.classList.add('hide');

    (pemasukan || []).forEach((item) => {
        let aksiTd = isAdmin ? `<td class="p-2 text-right"><button onclick="deletePemasukan('${item.id}')" class="text-red-500 underline text-[10px]">Hapus</button></td>` : ``;
        tbody.innerHTML += `<tr><td class="p-2">${item.ket}</td><td class="p-2 font-semibold text-emerald-600">${formatRupiah(item.nominal)}</td><td class="p-2 text-gray-400">${item.date}</td>${aksiTd}</tr>`;
    });
}

async function deletePemasukan(id) {
    if(confirm('Hapus data pemasukan ini?')) {
        await _supabase.from('pemasukan').delete().eq('id', id);
        renderAllData();
    }
}

async function renderPengeluaran() {
    let { data: pengeluaran } = await _supabase.from('pengeluaran').select('*');
    let totalKeluar = (pengeluaran || []).reduce((sum, item) => sum + Number(item.nominal), 0);
    
    document.getElementById('rekapTotalPengeluaran').innerText = formatRupiah(totalKeluar);

    let tbody = document.getElementById('pengeluaranTableBody');
    let storyList = document.getElementById('pengeluaranStoryList');
    let thAksi = document.getElementById('thAksiPengeluaran');
    tbody.innerHTML = '';
    storyList.innerHTML = '';

    let isAdmin = currentUser.role === 'admin';
    if(isAdmin) thAksi.classList.remove('hide');
    else thAksi.classList.add('hide');

    (pengeluaran || []).forEach((item) => {
        let aksiTd = isAdmin ? `<td class="p-2 text-right"><button onclick="deletePengeluaran('${item.id}')" class="text-red-500 underline text-[10px]">Hapus</button></td>` : ``;
        tbody.innerHTML += `<tr><td class="p-2 font-medium">${item.ket} (${formatRupiah(item.nominal)})</td><td class="p-2 text-gray-500">${item.time}, ${item.date}</td>${aksiTd}</tr>`;
        storyList.innerHTML += `<div class="p-3 bg-pastel-bg rounded-xl text-xs flex justify-between items-center"><div><span class="font-bold text-gray-700">${item.ket}</span><div class="text-[10px] text-gray-400">${item.time} - ${item.date} (${item.year})</div></div><span class="font-bold text-red-500">-${formatRupiah(item.nominal)}</span></div>`;
    });
}

async function deletePengeluaran(id) {
    if(confirm('Hapus data pengeluaran ini?')) {
        await _supabase.from('pengeluaran').delete().eq('id', id);
        renderAllData();
    }
}

async function populateTargetUsers() {
    let { data: members } = await _supabase.from('profiles').select('*');
    let select = document.getElementById('msgTargetUser');
    select.innerHTML = '';
    (members || []).filter(m => m.role === 'user').forEach(m => {
        select.innerHTML += `<option value="${m.username}">${m.name} (@${m.username})</option>`;
    });
}

async function sendUserMessage() {
    let target = document.getElementById('msgTargetUser').value;
    let msg = document.getElementById('msgContentText').value.trim();
    if(!msg) { alert('Pesan tidak boleh kosong!'); return; }

    await _supabase.from('messages').upsert({ username: target, content: msg, updated_at: new Date() }, { onConflict: 'username' });
    document.getElementById('msgContentText').value = '';
    alert('Pesan khusus berhasil dikirim!');
}

async function loadUserMessage() {
    let { data: msgData } = await _supabase.from('messages').select('*').eq('username', currentUser.username);
    let box = document.getElementById('userMessageContent');
    if(msgData && msgData.length > 0) {
        box.innerText = msgData[0].content;
        box.classList.remove('italic');
    } else {
        box.innerText = "Belum ada pesan dari Administrator / Bendahara.";
        box.classList.add('italic');
    }
}

function openMemberModal(role) {
    document.getElementById('modalTargetRole').value = role;
    document.getElementById('modalMemberTitle').innerText = role === 'bendahara' ? 'Tambah Akun Bendahara Baru' : 'Tambah Member Baru';
    document.getElementById('modalMember').classList.remove('hide');
}
function closeMemberModal() { document.getElementById('modalMember').classList.add('hide'); }

async function saveNewAccount() {
    let role = document.getElementById('modalTargetRole').value;
    let name = document.getElementById('newMemberName').value.trim();
    let username = document.getElementById('newMemberUsername').value.trim();
    let pass = document.getElementById('newMemberPassword').value.trim();
    let avatar = document.getElementById('newMemberAvatar').value.trim();

    if(!name || !username || !pass) { alert('Nama, Username, dan Password wajib diisi!'); return; }

    let { data: allMembers } = await _supabase.from('profiles').select('*');
    let prefix = role === 'bendahara' ? 'BN-00' : 'MB-00';
    let newId = prefix + ((allMembers?.length || 0) + 1);

    let { error } = await _supabase.from('profiles').insert([{
        member_id: newId,
        name,
        username,
        password: pass,
        role,
        status: 'Aktif',
        avatar
    }]);

    if (error) {
        alert('Gagal menambah akun (mungkin username sudah terdaftar).');
    } else {
        closeMemberModal();
        renderMembers();
        alert('Akun baru berhasil ditambahkan ke database!');
    }
}

function openPemasukanModal() { document.getElementById('modalPemasukan').classList.remove('hide'); }
function closePemasukanModal() { document.getElementById('modalPemasukan').classList.add('hide'); }
async function saveNewPemasukan() {
    let ket = document.getElementById('inPemasukanKet').value;
    let nominal = document.getElementById('inPemasukanNominal').value;
    if(!ket || !nominal) return;
    let now = new Date();
    let dateStr = String(now.getDate()).padStart(2,'0') + '/' + String(now.getMonth()+1).padStart(2,'0') + '/' + now.getFullYear();
    
    await _supabase.from('pemasukan').insert([{ ket, nominal: Number(nominal), date: dateStr }]);
    closePemasukanModal();
    renderAllData();
}

function openPengeluaranModal() { document.getElementById('modalPengeluaran').classList.remove('hide'); }
function closePengeluaranModal() { document.getElementById('modalPengeluaran').classList.add('hide'); }
async function saveNewPengeluaran() {
    let ket = document.getElementById('inPengeluaranKet').value;
    let nominal = document.getElementById('inPengeluaranNominal').value;
    if(!ket || !nominal) return;
    let now = new Date();
    let timeStr = String(now.getHours()).padStart(2,'0') + ':' + String(now.getMinutes()).padStart(2,'0');
    let dateStr = String(now.getDate()).padStart(2,'0') + '/' + String(now.getMonth()+1).padStart(2,'0') + '/' + now.getFullYear();
    
    await _supabase.from('pengeluaran').insert([{ ket, nominal: Number(nominal), time: timeStr, date: dateStr, year: String(now.getFullYear()) }]);
    closePengeluaranModal();
    renderAllData();
}

window.onload = function() {
    checkAuthSession();
};