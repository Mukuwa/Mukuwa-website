/* ============================================================
   MUKUWA QUEUE + FLOOR MODE
   ============================================================ */

const QUEUE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbzw6h1i5Nsh8bhuXI45UWdik4mKvUcw_8qG6NJH_9vNGpXbhyp20_KwxDf3anWb8LF9bA/exec";
const REFRESH_MS = 30000; // 30 seconds
const DEVICE_ID_KEY = "mukuwaFloorDeviceId";
const FLOOR_PAIRED_KEY = "mukuwaFloorPaired";

let floorMode = false;
let queueData = [];

/* ---------- Clock ---------- */
function updateClock() {
  const el = document.getElementById("queueClock");
  if (!el) return;
  el.textContent = new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
}

/* ---------- Helpers ---------- */
function getOrCreateDeviceId() {
  let id = localStorage.getItem(DEVICE_ID_KEY);
  if (!id) {
    id = "dev-" + Math.random().toString(36).slice(2) + Date.now().toString(36);
    localStorage.setItem(DEVICE_ID_KEY, id);
  }
  return id;
}
function isPaired() {
  return localStorage.getItem(FLOOR_PAIRED_KEY) === "true";
}
function statusClass(s) {
  s = String(s || "").toLowerCase();
  if (s.includes("progress") || s.includes("approved")) return "status-active";
  if (s.includes("done")) return "status-done";
  return "status-pending";
}
function formatTime12(t) {
  if (!t) return "";
  const [h, m] = String(t).split(":");
  const hour = parseInt(h, 10);
  const ampm = hour >= 12 ? "PM" : "AM";
  const h12 = ((hour + 11) % 12) + 1;
  return `${h12}:${m} ${ampm}`;
}

/* ---------- Render ---------- */
function renderQueue(items) {
  queueData = items || [];
  const list = document.getElementById("queueList");
  const updated = document.getElementById("queueUpdated");

  if (!queueData.length) {
    list.innerHTML = `<p class="queue-empty">No appointments scheduled for today.</p>`;
    if (updated) updated.textContent = "Updated " + new Date().toLocaleTimeString();
    return;
  }

  list.innerHTML = queueData.map(item => `
    <article class="queue-card">
      <div class="queue-number">${item.queueNumber}</div>
      <div class="queue-details">
        <div class="queue-service">${item.style} · ${item.size} · ${item.length}</div>
        <div class="queue-meta">
          <span class="queue-time">${formatTime12(item.time)}</span>
          <span class="queue-braider">${item.braider}</span>
        </div>
      </div>
      <div class="queue-status ${statusClass(item.status)}">${item.status}</div>
      ${floorMode ? `
        <div class="floor-actions">
          <button class="floor-btn" data-row="${item.row}" data-status="In Progress">Start</button>
          <button class="floor-btn floor-btn--done" data-row="${item.row}" data-status="Done">Done</button>
          <button class="floor-btn floor-btn--cancel" data-row="${item.row}" data-status="Cancelled">Cancel</button>
        </div>
      ` : ""}
    </article>
  `).join("");

  if (updated) updated.textContent = "Updated " + new Date().toLocaleTimeString();

  if (floorMode) {
    list.querySelectorAll(".floor-btn").forEach(btn => {
      btn.addEventListener("click", () => floorUpdate(btn.dataset.row, btn.dataset.status));
    });
  }
}

/* ---------- Public fetch ---------- */
async function fetchQueue() {
  try {
    if (floorMode && isPaired()) {
      const res = await fetch(QUEUE_SCRIPT_URL, {
        method: "POST",
        body: JSON.stringify({ action: "floorList", deviceId: getOrCreateDeviceId() }),
        headers: { "Content-Type": "text/plain;charset=utf-8" }
      });
      const data = await res.json();
      if (data.result === "success") renderQueue(data.queue);
      return;
    }

    const res = await fetch(QUEUE_SCRIPT_URL);
    const data = await res.json();
    if (data.result === "success") renderQueue(data.queue);
  } catch (err) {
    console.error("Queue fetch failed:", err);
  }
}

/* ---------- Floor Mode ---------- */
function enterFloorUI() {
  floorMode = true;
  document.getElementById("floorUnlockBtn").style.display = "none";
  document.getElementById("floorBar").style.display = "flex";
  fetchQueue();
}
function exitFloorUI() {
  floorMode = false;
  document.getElementById("floorUnlockBtn").style.display = "block";
  document.getElementById("floorBar").style.display = "none";
  fetchQueue();
}

async function floorUpdate(row, status) {
  try {
    const res = await fetch(QUEUE_SCRIPT_URL, {
      method: "POST",
      body: JSON.stringify({
        action: "floorUpdate",
        deviceId: getOrCreateDeviceId(),
        row: Number(row),
        status: status
      }),
      headers: { "Content-Type": "text/plain;charset=utf-8" }
    });
    const data = await res.json();
    if (data.result !== "success") {
      alert(data.message || "Update failed.");
    }
    fetchQueue();
  } catch (err) {
    alert("Network error updating status.");
  }
}

async function tryUnlock(pin) {
  const errEl = document.getElementById("floorError");
  errEl.textContent = "";
  try {
    const res = await fetch(QUEUE_SCRIPT_URL, {
      method: "POST",
      body: JSON.stringify({
        action: "floorUnlock",
        pin: pin,
        deviceId: getOrCreateDeviceId(),
        label: navigator.userAgent.slice(0, 60)
      }),
      headers: { "Content-Type": "text/plain;charset=utf-8" }
    });
    const data = await res.json();
    if (data.result === "success") {
      localStorage.setItem(FLOOR_PAIRED_KEY, "true");
      document.getElementById("floorModal").style.display = "none";
      enterFloorUI();
    } else {
      errEl.textContent = data.message || "Incorrect PIN.";
    }
  } catch (err) {
    errEl.textContent = "Network error.";
  }
}

/* ---------- Init ---------- */
document.addEventListener("DOMContentLoaded", () => {
  updateClock();
  setInterval(updateClock, 1000);

  const unlockBtn = document.getElementById("floorUnlockBtn");
  const exitBtn = document.getElementById("floorExitBtn");
  const modal = document.getElementById("floorModal");

  unlockBtn.addEventListener("click", () => {
    modal.style.display = "grid";
    document.getElementById("floorPinInput").value = "";
    document.getElementById("floorError").textContent = "";
  });
  exitBtn.addEventListener("click", () => {
    exitFloorUI();
    // Note: device remains paired; this just hides controls
  });
  document.getElementById("floorCancelBtn").addEventListener("click", () => {
    modal.style.display = "none";
  });
  document.getElementById("floorConfirmBtn").addEventListener("click", () => {
    tryUnlock(document.getElementById("floorPinInput").value.trim());
  });
  document.getElementById("floorPinInput").addEventListener("keydown", (e) => {
    if (e.key === "Enter") tryUnlock(e.target.value.trim());
  });

  // If device is already paired, drop straight into Floor Mode
  if (isPaired()) {
    enterFloorUI();
  } else {
    fetchQueue();
  }
  setInterval(fetchQueue, REFRESH_MS);
});
