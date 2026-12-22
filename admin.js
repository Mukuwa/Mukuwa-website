/* ============================================================
   MUKUWA ADMIN — admin.js (Phase 1: bookings)
   ============================================================ */

const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbzw6h1i5Nsh8bhuXI45UWdik4mKvUcw_8qG6NJH_9vNGpXbhyp20_KwxDf3anWb8LF9bA/exec";
const STORAGE_KEY = "mukuwaAdminKey";

const adminState = {
  key: null,
  bookings: [],
  refreshTimer: null,
  filter: "upcoming",
  from: "",
  to: ""
};

const STATUS_OPTIONS = ["Pending", "Approved", "In Progress", "Done", "Cancelled"];
const BRAIDER_OPTIONS = ["", "Amina", "Grace", "Fatou", "Nadia"];

/* ---------- Auth Gate ---------- */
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
  loadBookings();
  startAutoRefresh();
}

/* ---------- Fetch Bookings ---------- */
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
/* ---------- Render ---------- */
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
            ${BRAIDER_OPTIONS.filter(Boolean).map(name => `
              <option value="${name}" ${b.braider === name ? "selected" : ""}>${name}</option>
            `).join("")}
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

/* ---------- Update Booking ---------- */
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

/* ---------- Helpers ---------- */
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

function startAutoRefresh() {
  if (adminState.refreshTimer) clearInterval(adminState.refreshTimer);
  adminState.refreshTimer = setInterval(loadBookings, 30000);
}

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

  document.getElementById("applyRange").addEventListener("click", () => {
    const from = document.getElementById("rangeFrom").value;
    const to   = document.getElementById("rangeTo").value;
    if (!from && !to) {
      alert("Pick at least one date.");
      return;
    }
    adminState.filter = "range";
    adminState.from = from;
    adminState.to = to;
    // Visually mark "All" chip as active to indicate custom mode (optional)
    chips.forEach(c => c.classList.remove("active"));
    loadBookings();
  });
}

/* ---------- Init ---------- */
document.addEventListener("DOMContentLoaded", () => {
  wireFilters();

  const savedKey = localStorage.getItem(STORAGE_KEY);
  if (savedKey) {
    adminState.key = savedKey;
    showPanel();
    loadBookings();
    startAutoRefresh();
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
    if (data.result === "success") {
      alert("All floor devices have been unpaired.");
    } else {
      alert(data.message || "Failed to reset devices.");
    }
  } catch (err) {
    alert("Network error.");
  }
});
});


