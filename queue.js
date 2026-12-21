/* ============================================================
   MUKUWA QUEUE — queue.js
   ============================================================ */

const QUEUE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbzw6h1i5Nsh8bhuXI45UWdik4mKvUcw_8qG6NJH_9vNGpXbhyp20_KwxDf3anWb8LF9bA/exec";
const REFRESH_MS = 30000; // 30 seconds

function updateClock() {
  const el = document.getElementById("queueClock");
  if (!el) return;
  const now = new Date();
  el.textContent = now.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit"
  });
}

function statusClass(status) {
  const s = String(status || "").toLowerCase();
  if (s.includes("progress") || s.includes("approved")) return "status-active";
  if (s.includes("done")) return "status-done";
  return "status-pending";
}

function renderQueue(items) {
  const list = document.getElementById("queueList");
  const updated = document.getElementById("queueUpdated");
  if (!list) return;

  if (!items || items.length === 0) {
    list.innerHTML = `<p class="queue-empty">No appointments scheduled for today.</p>`;
    if (updated) updated.textContent = "Updated " + new Date().toLocaleTimeString();
    return;
  }

  list.innerHTML = items.map(item => `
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
    </article>
  `).join("");

  if (updated) updated.textContent = "Updated " + new Date().toLocaleTimeString();
}

function formatTime12(t) {
  if (!t) return "";
  const [h, m] = String(t).split(":");
  const hour = parseInt(h, 10);
  const ampm = hour >= 12 ? "PM" : "AM";
  const h12 = ((hour + 11) % 12) + 1;
  return `${h12}:${m} ${ampm}`;
}

async function fetchQueue() {
  try {
    const res = await fetch(QUEUE_SCRIPT_URL);
    const data = await res.json();
    if (data.result === "success") {
      renderQueue(data.queue);
    } else {
      console.error("Queue error:", data.message);
    }
  } catch (err) {
    console.error("Queue fetch failed:", err);
    const list = document.getElementById("queueList");
    if (list && list.querySelector(".queue-empty")?.textContent.includes("Loading")) {
      list.innerHTML = `<p class="queue-empty">Unable to load queue. Retrying…</p>`;
    }
  }
}

document.addEventListener("DOMContentLoaded", () => {
  updateClock();
  setInterval(updateClock, 1000);
  fetchQueue();
  setInterval(fetchQueue, REFRESH_MS);
});
