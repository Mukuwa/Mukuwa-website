/* ============================================================
   MUKUWA ADMIN — admin.js (Complete: Bookings, Styles, Team, News, Photos, Settings)
   ============================================================ */

const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbzw6h1i5Nsh8bhuXI45UWdik4mKvUcw_8qG6NJH_9vNGpXbhyp20_KwxDf3anWb8LF9bA/exec";
const STORAGE_KEY = "mukuwaAdminKey";

let servicesCache = null;

const adminState = {
  key: null,
  bookings: [],
  refreshTimer: null,
  filter: "upcoming",
  from: "",
  to: ""
};

const STATUS_OPTIONS = ["Pending", "Approved", "In Progress", "Done", "Cancelled"];
//const BRAIDER_OPTIONS = ["", "Amina", "Grace", "Fatou", "Nadia"];

function getBraiderNames() {
  return (servicesCache?.team || []).map(m => m.name).filter(Boolean);
}

/* ============================================================
   AUTH GATE
   ============================================================ */
function showGate() {
  document.getElementById("keyGate").style.display = "block";
  document.getElementById("adminPanel").style.display = "none";
}
function showPanel() {
  document.getElementById("keyGate").style.display = "none";
  document.getElementById("adminPanel").style.display = "block";
}

function unlockWithKey(key) {
  if (!key || key.length < 8) {
    document.getElementById("errorKey").textContent = "Enter a valid admin key.";
    return;
  }
  localStorage.setItem(STORAGE_KEY, key);
  adminState.key = key;
  showPanel();
  loadServicesFromGithub().then(() => {
    loadBookings();
    startAutoRefresh();
  });
}

/* ============================================================
   BOOKINGS
   ============================================================ */
async function loadBookings() {
  const statusEl = document.getElementById("adminStatus");
  statusEl.textContent = "Loading bookings…";

  const payload = {
    action: "adminList",
    key: adminState.key,
    filter: adminState.filter,
    from: adminState.from,
    to: adminState.to
  };

  try {
    const res = await fetch(SCRIPT_URL, {
      method: "POST",
      body: JSON.stringify(payload),
      headers: { "Content-Type": "text/plain;charset=utf-8" }
    });
    const data = await res.json();

    if (data.result !== "success") {
      statusEl.textContent = data.message || "Failed to load.";
      return;
    }

    adminState.bookings = data.bookings || [];
    renderBookings();
    statusEl.textContent = `Updated ${new Date().toLocaleTimeString()} · ${adminState.bookings.length} booking(s) · filter: ${adminState.filter}`;
  } catch (err) {
    console.error("Load error:", err);
    statusEl.textContent = "Network error loading bookings.";
  }
}

function renderBookings() {
  const list = document.getElementById("bookingList");
  if (!list) return;

  if (!adminState.bookings.length) {
    list.innerHTML = `<p style="text-align:center;color:var(--muted);padding:40px;">No bookings yet.</p>`;
    return;
  }

  list.innerHTML = adminState.bookings.map(b => `
    <article class="booking-card" data-row="${b.row}">
      <div class="booking-top">
        <div>
          <strong>${b.name || "—"}</strong>
          <span class="booking-date">${b.date} · ${formatTime12(b.time)}</span>
        </div>
        <span class="booking-status status-${(b.status || "Pending").toLowerCase().replace(/\s+/g,"-")}">
          ${b.status || "Pending"}
        </span>
      </div>

      <div class="booking-details">
        <p><span>Service:</span> ${b.style} · ${b.size} · ${b.length}</p>
        <p><span>Hair:</span> ${labelHair(b.hairOption)}</p>
        <p><span>Phone:</span> ${b.phone || "—"}</p>
        <p><span>Email:</span> ${b.email || "—"}</p>
      </div>

      <div class="booking-controls">
        <label>
          <span>Status</span>
          <select class="status-select" data-row="${b.row}">
            ${STATUS_OPTIONS.map(s => `<option value="${s}" ${s === b.status ? "selected" : ""}>${s}</option>`).join("")}
          </select>
        </label>
        <label>
          <span>Braider</span>
          <select class="braider-select" data-row="${b.row}">
  <option value="" ${!b.braider ? "selected" : ""}>Unassigned</option>
  ${getBraiderNames().map(name => `
    <option value="${name}" ${b.braider === name ? "selected" : ""}>${name}</option>
  `).join("")}
  ${b.braider && !getBraiderNames().includes(b.braider) 
    ? `<option value="${b.braider}" selected>${b.braider} (former)</option>` 
    : ""}
</select>
        </label>
      </div>
    </article>
  `).join("");

   

  list.querySelectorAll(".status-select").forEach(sel => {
    sel.addEventListener("change", () => updateBooking(sel.dataset.row, { status: sel.value }));
  });
  list.querySelectorAll(".braider-select").forEach(sel => {
    sel.addEventListener("change", () => updateBooking(sel.dataset.row, { braider: sel.value }));
  });
}

async function updateBooking(row, payload) {
  try {
    const res = await fetch(SCRIPT_URL, {
      method: "POST",
      body: JSON.stringify({ action: "adminUpdate", key: adminState.key, row: Number(row), ...payload }),
      headers: { "Content-Type": "text/plain;charset=utf-8" }
    });
    const data = await res.json();
    if (data.result !== "success") {
      alert(data.message || "Update failed.");
      loadBookings();
    }
  } catch (err) {
    alert("Network error updating booking.");
    loadBookings();
  }
}

function startAutoRefresh() {
  if (adminState.refreshTimer) clearInterval(adminState.refreshTimer);
  adminState.refreshTimer = setInterval(loadBookings, 30000);
}

/* ============================================================
   FILTERS
   ============================================================ */
function wireFilters() {
  const chips = document.querySelectorAll(".filter-chip");
  const rangeBox = document.getElementById("filterRange");

  chips.forEach(chip => {
    chip.addEventListener("click", () => {
      chips.forEach(c => c.classList.remove("active"));
      chip.classList.add("active");

      const f = chip.dataset.filter;
      adminState.filter = f;

      if (f === "all") {
        rangeBox.style.display = "flex";
      } else {
        rangeBox.style.display = "none";
      }

      loadBookings();
    });
  });

  const applyBtn = document.getElementById("applyRange");
  if (applyBtn) {
    applyBtn.addEventListener("click", () => {
      const from = document.getElementById("rangeFrom").value;
      const to   = document.getElementById("rangeTo").value;
      if (!from && !to) {
        alert("Pick at least one date.");
        return;
      }
      adminState.filter = "range";
      adminState.from = from;
      adminState.to = to;
      chips.forEach(c => c.classList.remove("active"));
      loadBookings();
    });
  }
}

/* ============================================================
   SERVICES (from GitHub via Apps Script)
   ============================================================ */
async function loadServicesFromGithub() {
  const res = await fetch(SCRIPT_URL, {
    method: "POST",
    body: JSON.stringify({ action: "adminGetServices", key: adminState.key }),
    headers: { "Content-Type": "text/plain;charset=utf-8" }
  });
  const data = await res.json();
  if (data.result === "success") {
    servicesCache = data.services;
    renderStylesEditor();
    renderTeamEditor();
    renderNewsEditor();
    renderPhotoLists();
    const lc = document.getElementById("lengthChartPath");
    if (lc) lc.value = servicesCache.lengthChart?.image || "";
  } else {
    alert(data.message || "Failed to load services.");
  }
}

/* ============================================================
   STYLES EDITOR
   ============================================================ */
function renderStylesEditor() {
  const wrap = document.getElementById("stylesEditor");
  if (!wrap || !servicesCache) return;
  wrap.innerHTML = servicesCache.styles.map((s, idx) => `
    <article class="style-edit card" data-idx="${idx}">
      <div class="style-edit-head">
        <strong>${s.name}</strong>
        <button class="mini-btn danger" onclick="removeStyle(${idx})">Remove</button>
      </div>
      <label>Name <input type="text" data-field="name" value="${s.name}" /></label>
      <label>Description <input type="text" data-field="description" value="${s.description || ''}" /></label>
      <div class="price-grid-edit">
        ${["Jumbo","Large","Medium","Small","Extra Small"].map(size => `
          <div class="price-row">
            <span>${size}</span>
            ${["Neck","Shoulder","Bra Strap","Waist","Hip","Ankle"].map((len, li) => `
              <input type="number" data-field="labor" data-size="${size}" data-li="${li}"
                     value="${s.laborGrid?.[size]?.[li] ?? ''}" />
            `).join("")}
          </div>
        `).join("")}
      </div>
    </article>
  `).join("");
}

function collectStyles() {
  const cards = document.querySelectorAll("#stylesEditor .style-edit");
  const styles = [];
  cards.forEach(card => {
    const idx = Number(card.dataset.idx);
    const base = servicesCache.styles[idx];
    const s = JSON.parse(JSON.stringify(base));
    s.name = card.querySelector('[data-field="name"]').value.trim();
    s.description = card.querySelector('[data-field="description"]').value.trim();
    card.querySelectorAll('input[data-field="labor"]').forEach(inp => {
      const size = inp.dataset.size;
      const li = Number(inp.dataset.li);
      if (!s.laborGrid) s.laborGrid = {};
      if (!s.laborGrid[size]) s.laborGrid[size] = [0,0,0,0,0,0];
      s.laborGrid[size][li] = Number(inp.value) || 0;
    });
    styles.push(s);
  });
  return styles;
}

function removeStyle(idx) {
  if (!confirm("Remove this style?")) return;
  servicesCache.styles.splice(idx, 1);
  renderStylesEditor();
}

/*async function saveStyles() {
  const styles = collectStyles();
  const res = await fetch(SCRIPT_URL, {
    method: "POST",
    body: JSON.stringify({ action: "adminSaveStyles", key: adminState.key, styles }),
    headers: { "Content-Type": "text/plain;charset=utf-8" }
  });
  const data = await res.json();
  alert(data.result === "success" ? "Styles saved." : (data.message || "Save failed."));
}*/

/* ============================================================
   TEAM EDITOR
   ============================================================ */
function renderTeamEditor() {
  const wrap = document.getElementById("teamEditor");
  if (!wrap || !servicesCache) return;
  wrap.innerHTML = servicesCache.team.map((m, idx) => `
    <article class="team-edit card" data-idx="${idx}">
      <label>Name <input type="text" data-field="name" value="${m.name}" /></label>
      <label>Role <input type="text" data-field="role" value="${m.role || ''}" /></label>
      <label>Bio <input type="text" data-field="bio" value="${m.bio || ''}" /></label>
      <label>Specialties (comma-separated) <input type="text" data-field="specialties" value="${(m.specialties || []).join(', ')}" /></label>
      <label>Image path <input type="text" data-field="image" value="${m.image || ''}" /></label>
    </article>
  `).join("");
}

function collectTeam() {
  return Array.from(document.querySelectorAll("#teamEditor .team-edit")).map((card, i) => {
    const base = servicesCache.team[i] || {};
    return {
      ...base,
      name: card.querySelector('[data-field="name"]').value.trim(),
      role: card.querySelector('[data-field="role"]').value.trim(),
      bio: card.querySelector('[data-field="bio"]').value.trim(),
      specialties: card.querySelector('[data-field="specialties"]').value.split(",").map(x => x.trim()).filter(Boolean),
      image: card.querySelector('[data-field="image"]').value.trim()
    };
  });
}

async function saveTeam() {
  const team = collectTeam();
  const res = await fetch(SCRIPT_URL, {
    method: "POST",
    body: JSON.stringify({ action: "adminSaveTeam", key: adminState.key, team }),
    headers: { "Content-Type": "text/plain;charset=utf-8" }
  });
  const data = await res.json();
  if (data.result === "success") {
    alert("Team saved. Cloudflare will redeploy in ~30s.");
    await loadServicesFromGithub(); // refresh admin's in-memory copy + re-render
     loadBookings();                 // re-render Bookings so the Braider dropdown updates
  } else {
    alert(data.message || "Save failed.");
  }
}

async function saveStyles() {
  const styles = collectStyles();
  const res = await fetch(SCRIPT_URL, {
    method: "POST",
    body: JSON.stringify({ action: "adminSaveStyles", key: adminState.key, styles }),
    headers: { "Content-Type": "text/plain;charset=utf-8" }
  });
  const data = await res.json();
  if (data.result === "success") {
    alert("Styles saved. Cloudflare will redeploy in ~30s.");
    await loadServicesFromGithub();
  } else {
    alert(data.message || "Save failed.");
  }
}

async function saveNews() {
  const announcements = collectNews();
  const res = await fetch(SCRIPT_URL, {
    method: "POST",
    body: JSON.stringify({ action: "adminSaveAnnouncements", key: adminState.key, announcements }),
    headers: { "Content-Type": "text/plain;charset=utf-8" }
  });
  const data = await res.json();
  if (data.result === "success") {
    alert("Announcements saved. Cloudflare will redeploy in ~30s.");
    await loadServicesFromGithub();
  } else {
    alert(data.message || "Save failed.");
  }
}
/* ============================================================
   NEWS EDITOR
   ============================================================ */
function renderNewsEditor() {
  const wrap = document.getElementById("newsEditor");
  if (!wrap || !servicesCache) return;
  wrap.innerHTML = (servicesCache.announcements || []).map((a, idx) => `
    <article class="news-edit card" data-idx="${idx}">
      <label>Title <input type="text" data-field="title" value="${a.title || ''}" /></label>
      <label>Message <textarea data-field="message" rows="3">${a.message || ''}</textarea></label>
      <label>Date <input type="date" data-field="date" value="${(a.date || '').slice(0,10)}" /></label>
      <label class="inline-check"><input type="checkbox" data-field="isActive" ${a.isActive ? "checked" : ""}/> Active</label>
      <label class="inline-check"><input type="checkbox" data-field="isFeatured" ${a.isFeatured ? "checked" : ""}/> Featured (shows on home banner)</label>
    </article>
  `).join("");
}

function collectNews() {
  return Array.from(document.querySelectorAll("#newsEditor .news-edit")).map((card, i) => {
    const base = servicesCache.announcements?.[i] || {};
    return {
      ...base,
      title: card.querySelector('[data-field="title"]').value.trim(),
      message: card.querySelector('[data-field="message"]').value.trim(),
      date: card.querySelector('[data-field="date"]').value,
      isActive: card.querySelector('[data-field="isActive"]').checked,
      isFeatured: card.querySelector('[data-field="isFeatured"]').checked
    };
  });
}

/*async function saveNews() {
  const announcements = collectNews();
  const res = await fetch(SCRIPT_URL, {
    method: "POST",
    body: JSON.stringify({ action: "adminSaveAnnouncements", key: adminState.key, announcements }),
    headers: { "Content-Type": "text/plain;charset=utf-8" }
  });
  const data = await res.json();
  alert(data.result === "success" ? "Announcements saved." : (data.message || "Save failed."));
}
*/
/* ============================================================
   PHOTO LISTS + UPLOAD
   ============================================================ */
function renderPhotoLists() {
  const gallery = document.getElementById("galleryPhotoList");
  const team = document.getElementById("teamPhotoList");
  if (!gallery || !team || !servicesCache) return;

  gallery.innerHTML = (servicesCache.gallery || []).map(g => `
    <div class="photo-item" data-id="${g.id}" data-folder="gallery">
      <div class="photo-thumb">
        ${g.image ? `<img src="${g.image}" alt="${g.caption}">` : `<span>${g.caption}</span>`}
      </div>
      <div class="photo-info">
        <strong>${g.caption}</strong>
        <span>${g.image || "No image yet"}</span>
      </div>
      <label class="btn btn--gold photo-btn">
        Upload
        <input type="file" accept="image/*" hidden onchange="handlePhotoUpload(this, 'gallery', '${g.id}')" />
      </label>
    </div>
  `).join("");

  team.innerHTML = (servicesCache.team || []).map(t => `
    <div class="photo-item" data-id="${t.id}" data-folder="team">
      <div class="photo-thumb">
        ${t.image ? `<img src="${t.image}" alt="${t.name}">` : `<span>${t.initials || t.name}</span>`}
      </div>
      <div class="photo-info">
        <strong>${t.name}</strong>
        <span>${t.image || "No image yet"}</span>
      </div>
      <label class="btn btn--gold photo-btn">
        Upload
        <input type="file" accept="image/*" hidden onchange="handlePhotoUpload(this, 'team', '${t.id}')" />
      </label>
    </div>
  `).join("");


   gallery.innerHTML = (servicesCache.gallery || []).map(g => `
  <div class="photo-item" data-id="${g.id}" data-folder="gallery">
    <div class="photo-thumb">
      ${g.image ? `<img src="${g.image}?v=${Date.now()}" alt="${g.caption}">` : `<span>${g.caption}</span>`}
    </div>
    <div class="photo-info">
      <strong>${g.caption}</strong>
      <span>${g.image || "No image yet"}</span>
      <label style="display:block; margin-top:8px; font-size:.75rem; text-transform:uppercase; letter-spacing:.08em; color:var(--purple); font-weight:700;">
        Video embed URL (YouTube, Vimeo, Cloudflare Stream, Instagram, Facebook, TikTok)
        <input type="text" class="video-embed-input" data-id="${g.id}"
               value="${g.embedUrl || ''}" placeholder="https://www.youtube.com/watch?v=..."
               style="width:100%; padding:8px 10px; border:1.5px solid var(--border); border-radius:8px; font-size:.9rem; margin-top:4px;" />
      </label>
      <button class="mini-btn video-save-btn" data-id="${g.id}" style="margin-top:6px;">Save video embed</button>
    </div>
    <label class="btn btn--gold photo-btn">
      Upload poster / photo
      <input type="file" accept="image/*" hidden onchange="handlePhotoUpload(this, 'gallery', '${g.id}')" />
    </label>
  </div>
`).join("");
}

async function handlePhotoUpload(inputEl, folder, itemId) {
  const file = inputEl.files?.[0];
  if (!file) return;

  if (!file.type.startsWith("image/")) { alert("Please choose an image file."); return; }
  if (file.size > 4 * 1024 * 1024) { alert("Image must be under 4 MB."); return; }

  const base64 = await fileToBase64(file);
  const ext = file.name.split(".").pop().toLowerCase();
  const safeFilename = `${itemId}-${Date.now()}.${ext}`;

  const res = await fetch(SCRIPT_URL, {
    method: "POST",
    body: JSON.stringify({
      action: "adminUploadImage",
      key: adminState.key,
      folder,
      filename: safeFilename,
      base64
    }),
    headers: { "Content-Type": "text/plain;charset=utf-8" }
  });
  const up = await res.json();
  if (up.result !== "success") { alert(up.message || "Upload failed."); return; }

  const updateAction = folder === "team" ? "adminUpdateTeamImage" : "adminUpdateGalleryItem";
  const res2 = await fetch(SCRIPT_URL, {
    method: "POST",
    body: JSON.stringify({ action: updateAction, key: adminState.key, id: itemId, path: up.path }),
    headers: { "Content-Type": "text/plain;charset=utf-8" }
  });
  const upd = await res2.json();
  if (upd.result !== "success") { alert(upd.message || "Path update failed."); return; }

  alert("Uploaded! Cloudflare will redeploy in ~30 seconds.");
  await loadServicesFromGithub();
  renderPhotoLists();
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(",")[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/* ============================================================
   SETTINGS
   ============================================================ */
function populateSettings() {
  const pathInput = document.getElementById("lengthChartPath");
  if (pathInput && servicesCache) pathInput.value = servicesCache.lengthChart?.image || "";
  loadDevices();
}

async function loadDevices() {
  const el = document.getElementById("deviceList");
  if (!el) return;
  el.textContent = "Loading…";
  try {
    const res = await fetch(SCRIPT_URL, {
      method: "POST",
      body: JSON.stringify({ action: "adminListDevices", key: adminState.key }),
      headers: { "Content-Type": "text/plain;charset=utf-8" }
    });
    const data = await res.json();
    if (data.result !== "success") { el.textContent = data.message || "Failed to load."; return; }
    if (!data.devices?.length) { el.textContent = "No paired devices."; return; }
    el.innerHTML = data.devices.map(d => `
      <div style="padding:6px 0; border-bottom:1px solid var(--border);">
        <strong>${d.label || "Device"}</strong><br>
        <span style="font-size:.75rem;">${d.id}</span><br>
        <span style="font-size:.7rem; color:var(--muted);">Paired ${new Date(d.pairedAt).toLocaleString()}</span>
      </div>
    `).join("");
  } catch (err) {
    el.textContent = "Network error loading devices.";
  }
}

/* ============================================================
   TABS
   ============================================================ */
function wireTabs() {
  document.querySelectorAll(".admin-tab").forEach(tab => {
    tab.addEventListener("click", () => {
      const target = tab.dataset.tab;

      document.querySelectorAll(".admin-tab").forEach(t => t.classList.remove("active"));
      tab.classList.add("active");

      document.querySelectorAll(".admin-tab-panel").forEach(p => p.style.display = "none");

      const panel = document.getElementById(`tab-${target}`);
      if (!panel) {
        console.warn(`Panel #tab-${target} not found in DOM.`);
        return;
      }
      panel.style.display = "block";

      if (target === "bookings") return;

      const renderFor = (t) => {
        if (t === "photos")   renderPhotoLists();
        if (t === "styles")   renderStylesEditor();
        if (t === "team")     renderTeamEditor();
        if (t === "news")     renderNewsEditor();
        if (t === "settings") populateSettings();
          if (t === "help")     loadManual();
      };

      if (!servicesCache) {
        loadServicesFromGithub().then(() => renderFor(target));
      } else {
        renderFor(target);
      }
    });
  });
}
async function loadManual() {
  const wrap = document.getElementById("helpContent");
  if (!wrap || wrap.dataset.loaded === "true") return;
  wrap.textContent = "Loading manual…";
  try {
    const res = await fetch("manual-content.html?v=" + Date.now());
    if (!res.ok) throw new Error("manual fetch failed");
    const html = await res.text();
    wrap.innerHTML = html;
    wrap.dataset.loaded = "true";
  } catch (err) {
    wrap.textContent = "Could not load the manual.";
    console.error(err);
  }
}
/* ============================================================
   HELPERS
   ============================================================ */
function formatTime12(t) {
  if (!t) return "";
  const [h, m] = String(t).split(":");
  const hour = parseInt(h, 10);
  const ampm = hour >= 12 ? "PM" : "AM";
  const h12 = ((hour + 11) % 12) + 1;
  return `${h12}:${m} ${ampm}`;
}

function labelHair(val) {
  if (val === "own") return "Own hair";
  if (val === "straight") return "Straight (+$25)";
  if (val === "curly") return "Curly (per pack)";
  return val || "—";
}

/* ============================================================
   INIT (single, unified)
   ============================================================ */
document.addEventListener("DOMContentLoaded", () => {
  wireFilters();
  wireTabs();

  const savedKey = localStorage.getItem(STORAGE_KEY);
    if (savedKey) {
  adminState.key = savedKey;
  showPanel();
  loadServicesFromGithub().then(() => {
    loadBookings();
    startAutoRefresh();
  });
} else {
    showGate();
  }

  document.getElementById("unlockBtn").addEventListener("click", () => {
    unlockWithKey(document.getElementById("adminKeyInput").value.trim());
  });

  document.getElementById("adminKeyInput").addEventListener("keydown", (e) => {
    if (e.key === "Enter") unlockWithKey(e.target.value.trim());
  });

  document.getElementById("refreshBtn").addEventListener("click", loadBookings);

  document.getElementById("logoutBtn").addEventListener("click", () => {
    localStorage.removeItem(STORAGE_KEY);
    adminState.key = null;
    if (adminState.refreshTimer) clearInterval(adminState.refreshTimer);
    showGate();
  });

  document.getElementById("resetFloorBtn").addEventListener("click", async () => {
    if (!confirm("Unpair all floor devices? Every tablet/phone will need the floor PIN again.")) return;
    try {
      const res = await fetch(SCRIPT_URL, {
        method: "POST",
        body: JSON.stringify({ action: "floorResetDevices", key: adminState.key }),
        headers: { "Content-Type": "text/plain;charset=utf-8" }
      });
      const data = await res.json();
      if (data.result === "success") alert("All floor devices have been unpaired.");
      else alert(data.message || "Failed to reset devices.");
    } catch (err) {
      alert("Network error.");
    }
  });

  document.getElementById("saveStylesBtn").addEventListener("click", saveStyles);
  document.getElementById("saveTeamBtn").addEventListener("click", saveTeam);
  document.getElementById("saveNewsBtn").addEventListener("click", saveNews);
  document.getElementById("saveLengthChartBtn").addEventListener("click", async () => {
    const lengthChart = {
      image: document.getElementById("lengthChartPath").value.trim(),
      alt: "Mukuwa Braiding Length Chart",
      caption: "Length Chart — Neck to Ankle"
    };
    const res = await fetch(SCRIPT_URL, {
      method: "POST",
      body: JSON.stringify({ action: "adminSetLengthChart", key: adminState.key, lengthChart }),
      headers: { "Content-Type": "text/plain;charset=utf-8" }
    });
    const data = await res.json();
    alert(data.result === "success" ? "Length chart path saved." : (data.message || "Failed."));
  });
});

gallery.innerHTML = (servicesCache.gallery || []).map(g => `
  <div class="photo-item" data-id="${g.id}" data-folder="gallery">
    <div class="photo-thumb">
      ${g.image ? `<img src="${g.image}?v=${Date.now()}" alt="${g.caption}">` : `<span>${g.caption}</span>`}
    </div>
    <div class="photo-info">
      <strong>${g.caption}</strong>
      <span>${g.image || "No image yet"}</span>
      <label style="display:block; margin-top:8px; font-size:.75rem; text-transform:uppercase; letter-spacing:.08em; color:var(--purple); font-weight:700;">
        Video embed URL (YouTube, Vimeo, Cloudflare Stream, Instagram, Facebook, TikTok)
        <input type="text" class="video-embed-input" data-id="${g.id}"
               value="${g.embedUrl || ''}" placeholder="https://www.youtube.com/watch?v=..."
               style="width:100%; padding:8px 10px; border:1.5px solid var(--border); border-radius:8px; font-size:.9rem; margin-top:4px;" />
      </label>
      <button class="mini-btn video-save-btn" data-id="${g.id}" style="margin-top:6px;">Save video embed</button>
    </div>
    <label class="btn btn--gold photo-btn">
      Upload poster / photo
      <input type="file" accept="image/*" hidden onchange="handlePhotoUpload(this, 'gallery', '${g.id}')" />
    </label>
  </div>
`).join("");
