// =========================================================================
// KONFIGURASI SUPABASE & STATE
// =========================================================================
const SUPABASE_URL = "";      // Masukkan Project URL Supabase Anda
const SUPABASE_ANON_KEY = ""; // Masukkan Anon Public Key Supabase Anda
const STORAGE_BUCKET = "album-media";

const isSupabaseConfigured = SUPABASE_URL.startsWith("https://") && SUPABASE_ANON_KEY.length > 20;
const supabaseClient = isSupabaseConfigured ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

const LOCAL_STORAGE_KEY = "album_memories_v3";
const DEFAULT_MEMORIES = [
  {
    id: "demo-1",
    title: "Senja di Tepian Dermaga",
    category: "liburan",
    memory_date: "14 Agu 2026",
    caption: "Menunggu matahari terbenam sambil cerita santai tanpa sadar waktu sudah gelap.",
    image_url: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=900&q=80",
    storage_path: null
  }
];

let memories = [];
let currentFilter = "semua";
let pendingDeleteItem = null;
let compressedPhotoBlob = null;
let compressedPhotoDataUrl = null;

// =========================================================================
// NOTIFIKASI TOAST
// =========================================================================
const toastEl = document.getElementById("toast");
let toastTimer = null;

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("show"), 3200);
}

function updateStorageBadge(online) {
  const dot = document.getElementById("storageDot");
  const text = document.getElementById("storageText");
  if (online) {
    dot.className = "w-2 h-2 rounded-full bg-emerald-500";
    text.textContent = "Terhubung ke Cloud Supabase";
  } else {
    dot.className = "w-2 h-2 rounded-full bg-amber-500";
    text.textContent = "Mode Penyimpanan Lokal Perangkat";
  }
}

// =========================================================================
// KOMPRESI GAMBAR
// =========================================================================
async function compressImageFast(file, maxDimension = 1280, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Gagal membaca file"));
    reader.onload = (e) => {
      const img = new Image();
      img.onerror = () => reject(new Error("Format gambar tidak didukung"));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL("image/webp", quality);
        canvas.toBlob((blob) => {
          if (!blob) reject(new Error("Gagal kompresi"));
          else resolve({ blob, dataUrl });
        }, "image/webp", quality);
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}

// =========================================================================
// LOAD & RENDER ALBUM
// =========================================================================
async function loadMemories() {
  if (supabaseClient) {
    try {
      const { data, error } = await supabaseClient.from("memories").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      memories = data || [];
      updateStorageBadge(true);
      renderMemories();
      return;
    } catch (err) {
      console.warn("Fallback ke lokal:", err.message);
    }
  }
  const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
  memories = saved ? JSON.parse(saved) : [...DEFAULT_MEMORIES];
  updateStorageBadge(false);
  renderMemories();
}

function renderMemories() {
  const albumGrid = document.getElementById("albumGrid");
  const filtered = currentFilter === "semua" ? memories : memories.filter(item => item.category === currentFilter);

  if (!filtered.length) {
    albumGrid.innerHTML = `
      <div class="col-span-full text-center py-16 bg-white border border-slate-200 rounded-2xl text-slate-500">
        <div class="text-3xl mb-2">📸</div>
        <strong class="text-slate-700">Belum ada foto di kategori ini</strong>
        <p class="text-xs mt-1">Tekan tombol "+ Tambah Foto" untuk mulai mengisi kenangan.</p>
      </div>
    `;
    return;
  }

  albumGrid.innerHTML = filtered.map(item => `
    <article class="memory-card" data-id="${item.id}">
      <div class="relative w-full aspect-[4/3] overflow-hidden bg-slate-100 cursor-zoom-in" onclick="openLightbox('${item.id}')">
        <img src="${item.image_url}" alt="${escapeHtml(item.title)}" loading="lazy" class="w-full h-full object-cover transition-transform duration-500 hover:scale-105" />
        <span class="absolute top-3 left-3 text-[11px] font-semibold px-3 py-1 rounded-full bg-white/90 backdrop-blur-md text-slate-700 shadow-sm capitalize">${escapeHtml(item.category)}</span>
        <button type="button" class="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 backdrop-blur-md text-slate-700 grid place-items-center shadow-sm hover:bg-rose-50 hover:text-rose-600 transition" onclick="event.stopPropagation(); promptDelete('${item.id}')" title="Hapus">✕</button>
      </div>
      <div class="p-5 flex flex-col gap-2 bg-white">
        <div class="text-xs text-slate-400 font-medium">
          <span>📅 ${escapeHtml(item.memory_date || "Baru saja")}</span>
        </div>
        <h3 class="text-base font-bold text-slate-900 leading-snug">${escapeHtml(item.title)}</h3>
        <p class="text-xs md:text-sm text-slate-600 leading-relaxed">${escapeHtml(item.caption)}</p>
      </div>
    </article>
  `).join("");
}

function escapeHtml(str) {
  if (!str) return "";
  return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

// =========================================================================
// UPLOAD FOTO
// =========================================================================
const photoFileInput = document.getElementById("photoFileInput");
const photoPreview = document.getElementById("photoPreview");

photoFileInput.addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  const dropLabel = document.getElementById("dropzoneLabel");
  dropLabel.querySelector("strong").textContent = "Memproses foto...";
  try {
    const { blob, dataUrl } = await compressImageFast(file);
    compressedPhotoBlob = blob;
    compressedPhotoDataUrl = dataUrl;
    photoPreview.src = dataUrl;
    photoPreview.style.display = "block";
    dropLabel.querySelector("strong").textContent = "Foto siap ✓ (Ketuk ganti)";
  } catch (err) {
    showToast("Gagal memproses gambar.");
  }
});

document.getElementById("addMemoryForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!compressedPhotoBlob || !compressedPhotoDataUrl) {
    showToast("Pilih foto terlebih dahulu!");
    return;
  }
  const title = document.getElementById("memoryTitle").value.trim();
  const category = document.getElementById("memoryCategory").value;
  const memoryDate = document.getElementById("memoryDate").value.trim() || new Date().toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
  const caption = document.getElementById("memoryCaption").value.trim();

  const submitBtn = document.getElementById("submitMemoryBtn");
  const progressWrap = document.getElementById("uploadProgressWrap");
  const progressFill = document.getElementById("uploadProgressFill");

  submitBtn.disabled = true;
  progressWrap.style.display = "block";
  progressFill.style.width = "40%";

  const tempId = "mem-" + Date.now();
  let newMemory = { id: tempId, title, category, memory_date: memoryDate, caption, image_url: compressedPhotoDataUrl, storage_path: null };

  try {
    if (supabaseClient) {
      progressFill.style.width = "70%";
      const fileName = `photos/${Date.now()}-${Math.random().toString(36).substring(2, 8)}.webp`;
      const { error: upErr } = await supabaseClient.storage.from(STORAGE_BUCKET).upload(fileName, compressedPhotoBlob, { contentType: "image/webp" });
      if (upErr) throw upErr;
      const { data: pubUrl } = supabaseClient.storage.from(STORAGE_BUCKET).getPublicUrl(fileName);

      const { data: inserted, error: insErr } = await supabaseClient.from("memories").insert([{ title, category, memory_date: memoryDate, caption, image_url: pubUrl.publicUrl, storage_path: fileName }]).select().single();
      if (insErr) throw insErr;
      newMemory = inserted;
    }
    progressFill.style.width = "100%";
    memories.unshift(newMemory);
    if (!supabaseClient) localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(memories));

    renderMemories();
    resetAddForm();
    closeModal("addModal");
    showToast("Foto berhasil ditambahkan!");
  } catch (err) {
    memories.unshift(newMemory);
    renderMemories();
    resetAddForm();
    closeModal("addModal");
    showToast("Tersimpan secara lokal");
  } finally {
    submitBtn.disabled = false;
    setTimeout(() => { progressWrap.style.display = "none"; progressFill.style.width = "0%"; }, 400);
  }
});

function resetAddForm() {
  document.getElementById("addMemoryForm").reset();
  compressedPhotoBlob = null;
  compressedPhotoDataUrl = null;
  photoPreview.style.display = "none";
  document.getElementById("dropzoneLabel").querySelector("strong").textContent = "Ketuk untuk pilih foto";
}

window.promptDelete = function (id) {
  const target = memories.find(m => String(m.id) === String(id));
  if (!target) return;
  pendingDeleteItem = target;
  document.getElementById("deleteTargetName").textContent = target.title;
  openModal("deleteModal");
};

document.getElementById("confirmDeleteBtn").addEventListener("click", async () => {
  if (!pendingDeleteItem) return;
  const target = pendingDeleteItem;
  pendingDeleteItem = null;
  closeModal("deleteModal");

  memories = memories.filter(m => String(m.id) !== String(target.id));
  renderMemories();
  showToast("Foto dihapus");

  if (supabaseClient && !String(target.id).startsWith("demo-")) {
    try {
      if (target.storage_path) await supabaseClient.storage.from(STORAGE_BUCKET).remove([target.storage_path]);
      await supabaseClient.from("memories").delete().eq("id", target.id);
    } catch {}
  } else {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(memories));
  }
});

// =========================================================================
// MENU & MODALS
// =========================================================================
document.getElementById("categoryMenu").addEventListener("click", (e) => {
  const btn = e.target.closest(".menu-pill");
  if (!btn) return;
  document.querySelectorAll(".menu-pill").forEach(el => el.classList.remove("active"));
  btn.classList.add("active");
  currentFilter = btn.dataset.filter;
  renderMemories();
});

function openModal(id) { document.getElementById(id).classList.remove("hidden"); document.getElementById(id).classList.add("flex"); }
function closeModal(id) { document.getElementById(id).classList.remove("flex"); document.getElementById(id).classList.add("hidden"); }

document.getElementById("openAddModalBtn").addEventListener("click", () => openModal("addModal"));
document.getElementById("openMusicModalBtn").addEventListener("click", () => openModal("musicModal"));

document.querySelectorAll("[data-close]").forEach(btn => {
  btn.addEventListener("click", () => closeModal(btn.dataset.close));
});

window.openLightbox = function (id) {
  const item = memories.find(m => String(m.id) === String(id));
  if (!item) return;
  document.getElementById("lightboxImg").src = item.image_url;
  document.getElementById("lightboxCategory").textContent = item.category;
  document.getElementById("lightboxDate").textContent = item.memory_date || "";
  document.getElementById("lightboxTitle").textContent = item.title;
  document.getElementById("lightboxCaption").textContent = item.caption;
  openModal("lightboxModal");
};

// =========================================================================
// AUDIO PLAYER & SYNTH NOSTALGIA
// =========================================================================
const bgAudio = document.getElementById("bgAudio");
const musicPopupBtn = document.getElementById("musicPopupBtn");
let isMuted = false;
let usingCustomAudio = false;
let audioCtx = null;
let synthInterval = null;

function startAmbientSynth() {
  if (synthInterval || isMuted || usingCustomAudio) return;
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;
  if (!audioCtx) audioCtx = new AudioContext();
  if (audioCtx.state === "suspended") audioCtx.resume();

  const chords = [[261.63, 329.63, 392.00], [220.00, 261.63, 329.63], [174.61, 220.00, 261.63]];
  let step = 0;

  const playPad = () => {
    if (isMuted || usingCustomAudio || !audioCtx) return;
    const notes = chords[step % chords.length];
    step++;
    const now = audioCtx.currentTime;
    notes.forEach(freq => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.015, now + 0.8);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 3.3);
    });
  };
  playPad();
  synthInterval = setInterval(playPad, 3200);
}

function stopAmbientSynth() {
  if (synthInterval) { clearInterval(synthInterval); synthInterval = null; }
}

async function initMusic() {
  if (supabaseClient) {
    try {
      const { data } = await supabaseClient.from("site_settings").select("*").eq("id", 1).single();
      if (data?.music_url) {
        usingCustomAudio = true;
        bgAudio.src = data.music_url;
        document.getElementById("musicPopupTitle").textContent = data.music_title || "Lagu Kenangan";
        bgAudio.play().catch(() => {});
      }
    } catch {}
  }
  if (!usingCustomAudio) startAmbientSynth();
}

window.addEventListener("pointerdown", () => {
  if (!isMuted && !usingCustomAudio && audioCtx?.state === "suspended") audioCtx.resume();
}, { once: true });

musicPopupBtn.addEventListener("click", () => {
  isMuted = !isMuted;
  if (usingCustomAudio) {
    bgAudio.muted = isMuted;
    if (!isMuted && bgAudio.paused) bgAudio.play().catch(() => {});
  } else {
    if (isMuted) stopAmbientSynth();
    else startAmbientSynth();
  }
  if (isMuted) musicPopupBtn.classList.add("muted");
  else musicPopupBtn.classList.remove("muted");
});

document.getElementById("musicUploadForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const title = document.getElementById("musicTitleInput").value.trim() || "Lagu Kenangan";
  const file = document.getElementById("musicFileInput").files?.[0];
  if (!file) return;

  try {
    if (supabaseClient) {
      const path = `music/song-${Date.now()}.${file.name.split('.').pop() || 'mp3'}`;
      const { error } = await supabaseClient.storage.from(STORAGE_BUCKET).upload(path, file, { upsert: true });
      if (error) throw error;
      const { data: pub } = supabaseClient.storage.from(STORAGE_BUCKET).getPublicUrl(path);

      await supabaseClient.from("site_settings").update({ music_url: pub.publicUrl, music_title: title }).eq("id", 1);
      stopAmbientSynth();
      usingCustomAudio = true;
      bgAudio.src = pub.publicUrl;
      bgAudio.muted = false;
      bgAudio.play().catch(() => {});
      document.getElementById("musicPopupTitle").textContent = title;
      closeModal("musicModal");
      showToast("Lagu latar diperbarui!");
    }
  } catch (err) {
    showToast("Gagal upload lagu");
  }
});

// Inisialisasi awal
loadMemories();
initMusic();
if (window.lucide) lucide.createIcons();