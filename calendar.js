/* ============================================================
   MUKUWA BOOKING — calendar.js
   ============================================================ */

const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbzw6h1i5Nsh8bhuXI45UWdik4mKvUcw_8qG6NJH_9vNGpXbhyp20_KwxDf3anWb8LF9bA/exec";
const TURNSTILE_SITE_KEY = "0x4AAAAAAG5JRVRAhV_zwA2B"; // matches the data-sitekey in HTML

const state = {
  selectedDate: null,
  calendarMonth: new Date(),
  data: null
};

/* ---------- Custom Calendar ---------- */
function buildCalendar() {
  const container = document.getElementById("customCalendar");
  if (!container) return;

  const now = new Date();
  const year = state.calendarMonth.getFullYear();
  const month = state.calendarMonth.getMonth();

  const firstDay = new Date(year, month, 1).getDay(); // 0 Sun
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const monthLabel = state.calendarMonth.toLocaleString("en-US", { month: "long", year: "numeric" });

  let html = `
    <div class="cal-header">
      <button type="button" id="calPrev" class="cal-nav" aria-label="Previous month">‹</button>
      <span class="cal-title">${monthLabel}</span>
      <button type="button" id="calNext" class="cal-nav" aria-label="Next month">›</button>
    </div>
    <div class="cal-grid">
      ${["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map(d => `<div class="cal-day-name">${d}</div>`).join("")}
  `;

  // empty cells before day 1
  for (let i = 0; i < firstDay; i++) html += `<div class="cal-cell cal-empty"></div>`;

  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  for (let day = 1; day <= daysInMonth; day++) {
    const cellDate = new Date(year, month, day);
    const dayOfWeek = cellDate.getDay(); // 6 = Sat (closed), 0 = Sun (open)
    const isPast = cellDate < todayMidnight;
    const isSaturday = dayOfWeek === 6;
    const isDisabled = isPast || isSaturday;

    const isSelected =
      state.selectedDate &&
      cellDate.toDateString() === state.selectedDate.toDateString();

    const classes = ["cal-cell"];
    if (isDisabled) classes.push("cal-disabled");
    if (isSelected) classes.push("cal-selected");

    html += `<button type="button" class="${classes.join(" ")}" data-date="${cellDate.toISOString()}" ${isDisabled ? "disabled" : ""}>${day}</button>`;
  }

  html += `</div>`;
  container.innerHTML = html;

  // navigation
  document.getElementById("calPrev").addEventListener("click", () => {
    state.calendarMonth = new Date(year, month - 1, 1);
    buildCalendar();
  });
  document.getElementById("calNext").addEventListener("click", () => {
    state.calendarMonth = new Date(year, month + 1, 1);
    buildCalendar();
  });

  // date selection
  container.querySelectorAll(".cal-cell:not(.cal-disabled)").forEach(btn => {
    btn.addEventListener("click", () => {
      state.selectedDate = new Date(btn.dataset.date);
      document.getElementById("appointmentDate").value = state.selectedDate.toISOString().split("T")[0];
      clearError("errorDate");
      buildCalendar(); // re-render highlight
    });
  });
}

/* ---------- Inline Error Helpers ---------- */
function showError(id, msg) {
  const el = document.getElementById(id);
  if (el) el.textContent = msg;
}
function clearError(id) {
  const el = document.getElementById(id);
  if (el) el.textContent = "";
}

/* ---------- Time Slots 08:00–22:00 ---------- */
function buildTimeSlots() {
  const select = document.getElementById("appointmentTime");
  select.innerHTML = `<option value="" disabled selected>Select a time</option>`;
  for (let h = 8; h <= 22; h++) {
    for (const m of ["00", "30"]) {
      if (h === 22 && m === "30") continue;
      const val = `${String(h).padStart(2, "0")}:${m}`;
      const hour12 = ((h + 11) % 12) + 1;
      const ampm = h >= 12 ? "PM" : "AM";
      const opt = document.createElement("option");
      opt.value = val;
      opt.textContent = `${hour12}:${m} ${ampm}`;
      select.appendChild(opt);
    }
  }
}

/* ---------- Fetch services.json & Populate ---------- */
async function loadServices() {
  try {
    const res = await fetch("services.json");
    if (!res.ok) throw new Error("services.json fetch failed");
    state.data = await res.json();

    const styleSelect = document.getElementById("styleSelect");
    const lengthSelect = document.getElementById("lengthSelect");
    const sizeSelect = document.getElementById("sizeSelect");

    styleSelect.innerHTML = `<option value="" disabled selected>Select a style</option>`;
    state.data.styles.forEach(s => {
      const opt = document.createElement("option");
      opt.value = s.id;
      opt.textContent = s.name;
      styleSelect.appendChild(opt);
    });

    lengthSelect.innerHTML = `<option value="" disabled selected>Select a length</option>`;
    state.data.lengths.forEach(l => {
      const opt = document.createElement("option");
      opt.value = l.toLowerCase().replace(/\s+/g, "-");
      opt.textContent = l;
      lengthSelect.appendChild(opt);
    });

    sizeSelect.innerHTML = `<option value="" disabled selected>Select a size</option>`;
    state.data.sizes.forEach(sz => {
      const opt = document.createElement("option");
      opt.value = sz;
      opt.textContent = sz;
      sizeSelect.appendChild(opt);
    });

    // Pre-fill from homepage selection
    const saved = sessionStorage.getItem("mukuwaSelection");
    if (saved) {
      try {
        const sel = JSON.parse(saved);
        if (sel.styleId) styleSelect.value = sel.styleId;
        if (sel.length) lengthSelect.value = sel.length.toLowerCase().replace(/\s+/g, "-");
        if (sel.size) sizeSelect.value = sel.size;
        if (sel.hairId) {
          const radio = document.querySelector(`input[name="hairOption"][value="${sel.hairId}"]`);
          if (radio) radio.checked = true;
        }

        const form = document.getElementById("bookingForm");
        const banner = document.createElement("div");
        banner.className = "prefill-banner";
        banner.innerHTML = `
          <span>✨ Pre-filled from your selection:</span>
          <strong>${sel.styleName} · ${sel.size} · ${sel.length}${sel.total ? ` — Estimated $${sel.total}` : ""}</strong>
          <small style="opacity:.8;">(Final price confirmed in person)</small>
        `;
        form.insertBefore(banner, form.firstChild);
      } catch (e) {
        console.warn("Prefill failed", e);
      }
    }
  } catch (err) {
    console.error("Error loading services.json:", err);
    alert("Could not load services. Please refresh the page.");
  }
}

/* ---------- Validation ---------- */
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
function isValidPhone(phone) {
  // accepts +, digits, spaces, dashes, parens — 10–15 digits
  const digits = phone.replace(/\D/g, "");
  return digits.length >= 10 && digits.length <= 15;
}
function validateForm() {
  let valid = true;
  clearError("errorName");
  clearError("errorEmail");
  clearError("errorPhone");
  clearError("errorDate");
  clearError("errorTime");
  clearError("errorStyle");
  clearError("errorLength");
  clearError("errorSize");
  clearError("errorTurnstile");

  const name = document.getElementById("customerName").value.trim();
  const email = document.getElementById("customerEmail").value.trim();
  const phone = document.getElementById("phoneNumber").value.trim();
  const date = document.getElementById("appointmentDate").value;
  const time = document.getElementById("appointmentTime").value;
  const style = document.getElementById("styleSelect").value;
  const length = document.getElementById("lengthSelect").value;
  const size = document.getElementById("sizeSelect").value;

  if (name.length < 2) { showError("errorName", "Please enter your full name."); valid = false; }
  if (!isValidEmail(email)) { showError("errorEmail", "Enter a valid email address."); valid = false; }
  if (!isValidPhone(phone)) { showError("errorPhone", "Enter a valid phone number (10–15 digits)."); valid = false; }
  if (!date) { showError("errorDate", "Please select a date."); valid = false; }
  if (!time) { showError("errorTime", "Please select a time."); valid = false; }
  if (!style) { showError("errorStyle", "Please choose a style."); valid = false; }
  if (!length) { showError("errorLength", "Please choose a length."); valid = false; }
  if (!size) { showError("errorSize", "Please choose a size."); valid = false; }

  // Turnstile token
  const token = turnstile.getResponse();
  if (!token) { showError("errorTurnstile", "Please complete the verification."); valid = false; }

  return valid;
}

/* ---------- Submit Handler ---------- */
async function handleSubmit(e) {
  e.preventDefault();
  if (!validateForm()) return;

  const form = e.target;
  const submitBtn = form.querySelector('button[type="submit"]');
  const successMessage = document.getElementById("successMessage");
  const originalText = submitBtn.textContent;
  submitBtn.textContent = "Sending...";
  submitBtn.disabled = true;

  const formData = {
    name: document.getElementById("customerName").value.trim(),
    email: document.getElementById("customerEmail").value.trim(),
    phone: document.getElementById("phoneNumber").value.trim(),
    date: document.getElementById("appointmentDate").value,
    time: document.getElementById("appointmentTime").value,
    style: document.getElementById("styleSelect").value,
    length: document.getElementById("lengthSelect").value,
    size: document.getElementById("sizeSelect").value,
    hairOption: document.querySelector('input[name="hairOption"]:checked').value,
    turnstileToken: turnstile.getResponse()
  };

  try {
    const response = await fetch(SCRIPT_URL, {
      method: "POST",
      body: JSON.stringify(formData),
      headers: { "Content-Type": "text/plain;charset=utf-8" }
    });
    const result = await response.json();

    if (result.result === "success") {
      form.style.display = "none";
      successMessage.style.display = "block";
      document.getElementById("successDetail").textContent =
        `Thank you, ${formData.name.split(" ")[0]}! Your request for ${formData.date} at ${formData.time} has been received. We will text you to confirm.`;
      successMessage.scrollIntoView({ behavior: "smooth", block: "center" });
      // reset turnstile
      turnstile.reset();
    } else {
      // show server-side error (e.g. duplicate)
      alert(result.message || "Could not submit. Please try again.");
      submitBtn.textContent = originalText;
      submitBtn.disabled = false;
      turnstile.reset();
    }
  } catch (err) {
    console.error("Submit error:", err);
    alert("Network error. Please try again.");
    submitBtn.textContent = originalText;
    submitBtn.disabled = false;
    turnstile.reset();
  }
}

/* ---------- Init ---------- */
async function initBookingForm() {
  buildTimeSlots();
  await loadServices();
  buildCalendar();
  document.getElementById("bookingForm").addEventListener("submit", handleSubmit);
}

document.addEventListener("DOMContentLoaded", initBookingForm);
