/* app.js — Mukuwa homepage logic (fail-safe) */
const state = {
  data: null,
  styleId: null,
  hairId: "own",
  selected: { size: null, lengthIndex: null }
};
const money = (n) => `$${n.toLocaleString()}`;

async function init() {
  try {
    const res = await fetch("services.json?v=" + Date.now());
    if (!res.ok) throw new Error("services.json load failed (" + res.status + ")");
    state.data = await res.json();
  } catch (err) {
    console.error("Fatal: could not load services.json", err);
    return;
  }

  // Style/hair/grid/summary are only on services.html now.
  // These guards skip them automatically on the homepage.
  if (document.getElementById("styleSelect"))     renderStyleSelect();
  if (document.getElementById("hairOptions"))     renderHairOptions();
  if (document.getElementById("pricingGrid"))     renderGrid();
  if (document.getElementById("summary"))         updateSummary();

  // Homepage renderers
 // if (document.getElementById("lengthChartWrap")) renderLengthChart();
  if (document.getElementById("teamGrid"))        renderTeam();
  if (document.getElementById("announcementBanner")) renderAnnouncementBanner();
  if (document.getElementById("ratingCard"))      renderRating();
  if (document.getElementById("testimonialsGrid")) renderTestimonials();
}
function openLightbox(i) {
  lbIndex = i;
  showLightboxImage();
  const prev = document.getElementById("lightboxPrev");
  const next = document.getElementById("lightboxNext");
  if (prev) prev.style.display = "grid";
  if (next) next.style.display = "grid";
  const lb = document.getElementById("lightbox");
  lb.classList.add("open");
  lb.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}
function closeLightbox() {
  const lb = document.getElementById("lightbox");
  lb.classList.remove("open");
  lb.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
  const prev = document.getElementById("lightboxPrev");
  const next = document.getElementById("lightboxNext");
  if (prev) prev.style.display = "grid";
  if (next) next.style.display = "grid";
}
/*async function init() {
  try {
    const res = await fetch("services.json?v=" + Date.now());
    if (!res.ok) throw new Error("services.json failed to load (" + res.status + ")");
    state.data = await res.json();
  } catch (err) {
    console.error("Fatal: could not load services.json", err);
    return;
  }

  if (!state.data.styles?.length) return console.error("No styles array");
  if (!state.data.lengths?.length) return console.error("No lengths array");
  if (!state.data.sizes?.length) return console.error("No sizes array");

  state.styleId = state.data.styles[0].id;
  state.hairId = state.data.hairOptions?.own?.id || "own";

  if (document.getElementById("styleSelect")) renderStyleSelect();
  if (document.getElementById("hairOptions")) renderHairOptions();
  if (document.getElementById("pricingGrid")) renderGrid();
  if (document.getElementById("summary")) updateSummary();
  if (document.getElementById("teamGrid")) renderTeam();
  if (document.getElementById("announcementBanner")) renderAnnouncementBanner();
    if (document.getElementById("ratingCard"))      renderRating();
  if (document.getElementById("testimonialsGrid")) renderTestimonials();

  renderLengthChart(); // ← NEW: renders the length chart image from services.json
}*/
/* New functions */
function renderRating() {
  const summary = state.data.ratingSummary;
  const card = document.getElementById("ratingCard");
  if (!card || !summary || !summary.count) return; // hide if no real count yet
  const stars = "★".repeat(Math.round(summary.average)) + "☆".repeat(5 - Math.round(summary.average));
  document.getElementById("ratingStars").textContent = stars;
  document.getElementById("ratingText").textContent =
    `${summary.average.toFixed(1)} · ${summary.count} ${summary.source || "Google"} reviews`;
  const link = document.getElementById("ratingLink");
  link.href = summary.profileUrl;
  card.style.display = "flex";
}

function renderTestimonials() {
  const grid = document.getElementById("testimonialsGrid");
  const items = state.data.testimonials || [];
  if (!grid) return;
  if (!items.length) { grid.style.display = "none"; return; }
  grid.innerHTML = items.slice(0, 6).map(t => `
    <article class="testimonial-card">
      <div class="testimonial-stars">${"★".repeat(t.rating || 5)}${"☆".repeat(5 - (t.rating || 5))}</div>
      <p class="testimonial-quote">“${t.quote}”</p>
      <p class="testimonial-name">— ${t.name}${t.date ? ` · ${t.date}` : ""}</p>
    </article>
  `).join("");
}
/* ---------- STYLES DROPDOWN ---------- */
function renderStyleSelect() {
  const sel = document.getElementById("styleSelect");
  sel.innerHTML = state.data.styles
    .map((s) => `<option value="${s.id}">${s.name}</option>`)
    .join("");
  sel.value = state.styleId;
  sel.addEventListener("change", (e) => {
    state.styleId = e.target.value;
    state.selected = { size: null, lengthIndex: null };
    renderGrid();
    updateSummary();
  });
}

/* ---------- HAIR TYPE CHIPS ---------- */
function renderHairOptions() {
  const wrap = document.getElementById("hairOptions");
  if (!state.data.hairOptions) return;
  wrap.innerHTML = Object.values(state.data.hairOptions)
    .map((h) => `
      <label class="hair-chip ${h.id === state.hairId ? "active" : ""}">
        <input type="radio" name="hair" value="${h.id}" ${h.id === state.hairId ? "checked" : ""} />
        <span>${h.label}</span>
      </label>`)
    .join("");
  wrap.querySelectorAll('input[name="hair"]').forEach((input) => {
    input.addEventListener("change", (e) => {
      state.hairId = e.target.value;
      wrap.querySelectorAll(".hair-chip").forEach((c) => c.classList.remove("active"));
      e.target.closest(".hair-chip").classList.add("active");
      renderGrid();
      updateSummary();
    });
  });
}

/* ---------- HELPERS ---------- */
function currentStyle() {
  return state.data.styles.find((s) => s.id === state.styleId);
}
function packLengthForLengthIndex(idx) {
  return idx <= 2 ? "short" : "long";
}
function hairCostFor(style, size, lengthIndex) {
  const hair = state.data.hairOptions[state.hairId];
  if (!hair) return 0;
  if (hair.type === "flat") return hair.fee;
  const packs = style.estimatedPacks?.[size] ?? 0;
  return packs * (hair.packs?.[packLengthForLengthIndex(lengthIndex)] ?? 0);
}
function laborFor(style, size, lengthIndex) {
  return style.laborGrid?.[size]?.[lengthIndex] ?? 0;
}

/* ---------- MASTER PRICING GRID ---------- */
function renderGrid() {
  const table = document.getElementById("pricingGrid");
  if (!table) return;

  const { lengths, sizes } = state.data;
  const style = currentStyle();
  if (!style) return;

  table.querySelector("thead").innerHTML = `
    <tr>
      <th class="corner">Size \\ Length</th>
      ${lengths.map((l) => `<th>${l}</th>`).join("")}
    </tr>`;

  table.querySelector("tbody").innerHTML = sizes.map((size) => {
    const cells = lengths.map((_, li) => {
      const labor = laborFor(style, size, li);
      const hair = hairCostFor(style, size, li);
      const total = labor + hair;
      const isSel = state.selected.size === size && state.selected.lengthIndex === li;
      return `
        <td class="price-cell ${isSel ? "selected" : ""}" data-size="${size}" data-li="${li}">
          <span class="labor">${money(labor)}</span>
          ${hair > 0 ? `<span class="total-tag">${money(total)} total</span>` : ""}
        </td>`;
    }).join("");
    return `<tr><th class="row-head">${size}</th>${cells}</tr>`;
  }).join("");

  table.querySelectorAll(".price-cell").forEach((cell) => {
    cell.addEventListener("click", () => {
      state.selected.size = cell.dataset.size;
      state.selected.lengthIndex = Number(cell.dataset.li);
      renderGrid();
      updateSummary();
    });
  });
}

/* ---------- SUMMARY ---------- */
function updateSummary() {
  const { size, lengthIndex } = state.selected;
  const laborOut = document.getElementById("laborOut");
  const hairOut = document.getElementById("hairOut");
  const totalOut = document.getElementById("totalOut");
  const note = document.getElementById("summaryNote");
  const btn = document.getElementById("bookBtn");

  if (!laborOut || !hairOut || !totalOut || !note || !btn) return;

  if (size === null || lengthIndex === null) {
    laborOut.textContent = "—";
    hairOut.textContent = "—";
    totalOut.textContent = "—";
    note.textContent = "Select a cell in the grid to see your total.";
    btn.classList.add("disabled");
    return;
  }

  const style = currentStyle();
  const labor = laborFor(style, size, lengthIndex);
  const hair = hairCostFor(style, size, lengthIndex);
  const total = labor + hair;

  laborOut.textContent = money(labor);
  hairOut.textContent = hair === 0 ? "$0 (own hair)" : money(hair);
  totalOut.textContent = money(total);
  btn.classList.remove("disabled");

  const h = state.data.hairOptions[state.hairId];
  if (h?.type === "perPack") {
    const packs = style.estimatedPacks?.[size] ?? 0;
    const type = packLengthForLengthIndex(lengthIndex);
    note.textContent = `≈ ${packs} packs × $${h.packs[type]} (${type}) — final pack count confirmed in person.`;
  } else if (state.hairId === "straight") {
    note.textContent = "Flat $25 straight braiding hair fee included.";
  } else {
    note.textContent = "Bringing your own hair — no extra fee.";
  }

  sessionStorage.setItem("mukuwaSelection", JSON.stringify({
    styleId: style.id, styleName: style.name,
    size, length: state.data.lengths[lengthIndex],
    hairId: state.hairId, labor, hair, total
  }));
}

/* ---------- TEAM PREVIEW ---------- */
function renderTeam() {
  const grid = document.getElementById("teamGrid");
  if (!grid || !state.data.team) return;
  grid.innerHTML = state.data.team.map((m, i) => `
    <article class="team-card">
      <div class="avatar" data-tone="${i % 4}">${m.initials || m.name?.slice(0,2).toUpperCase()}</div>
      <h3 class="team-name">${m.name}</h3>
      <p class="team-role">${m.role}</p>
      <div class="team-specialties">
        ${(m.specialties || []).map((s) => `<span>${s}</span>`).join("")}
      </div>
    </article>`).join("");
}

/* ---------- ANNOUNCEMENT BANNER ---------- */
function renderAnnouncementBanner() {
  if (localStorage.getItem("mukuwaBannerDismissed") === "true") return;
  const featured = state.data.announcements?.find(a => a.isActive && a.isFeatured);
  if (!featured) return;

  const banner = document.getElementById("announcementBanner");
  document.getElementById("bannerTitle").textContent = featured.title;
  document.getElementById("bannerMessage").textContent = `— ${featured.message}`;
  banner.style.display = "block";
  setTimeout(() => banner.classList.add("visible"), 100);

  document.getElementById("closeBanner").addEventListener("click", () => {
    banner.classList.remove("visible");
    setTimeout(() => { banner.style.display = "none"; }, 300);
    localStorage.setItem("mukuwaBannerDismissed", "true");
  });
}

/* ---------- LENGTH CHART ---------- */
function renderLengthChart() {
  const wrap = document.getElementById("lengthChartWrap");
  if (!wrap) return;

  const cfg = state.data.lengthChart;
  if (!cfg || !cfg.image) {
    // Graceful fallback: no image path in services.json
    wrap.innerHTML = `<div class="length-chart-fallback" style="padding:24px;text-align:center;color:var(--muted);">Length Chart coming soon.</div>`;
    return;
  }

  wrap.innerHTML = `
    <button class="length-chart-btn" id="lengthChartBtn" aria-label="View Length Chart">
      <img src="${cfg.image}" alt="${cfg.alt || 'Length Chart'}" loading="lazy"
           onerror="this.parentElement.parentElement.innerHTML='<div style=&quot;padding:24px;text-align:center;color:var(--muted);&quot;>Length Chart image not found.</div>';" />
    </button>`;

  // Wire click → lightbox
  const btn = document.getElementById("lengthChartBtn");
  if (btn) {
    btn.addEventListener("click", () => openChartLightbox(cfg.image, cfg.caption || "Length Chart"));
  }
}

/* ---------- CHART LIGHTBOX ---------- */
function openChartLightbox(src, caption) {
  const lb = document.getElementById("lightbox");
  const img = document.getElementById("lightboxImg");
  const cap = document.getElementById("lightboxCaption");
  if (!lb || !img || !cap) return;

  img.src = src;
  img.alt = caption;
  img.style.display = "block";
  cap.textContent = caption;

  // Hide prev/next since this is a single image
  const prev = document.getElementById("lightboxPrev");
  const next = document.getElementById("lightboxNext");
  if (prev) prev.style.display = "none";
  if (next) next.style.display = "none";

  lb.classList.add("open");
  lb.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}
/* ============================================================
   SIZE HEAD MAPS + CHART LIGHTBOX
   ============================================================ */

const lbImages = [
  { label: "Jumbo",       src: "images/jumbo.png" },
  { label: "Large",       src: "images/large.png" },
  { label: "Medium",      src: "images/medium.png" },
  { label: "Small",       src: "images/small.png" },
  { label: "Extra Small", src: "images/extra-small.png" }
];
let lbIndex = 0;

function openLightbox(i) {
  lbIndex = i;
  showLightboxImage();
  const prev = document.getElementById("lightboxPrev");
  const next = document.getElementById("lightboxNext");
  if (prev) prev.style.display = "grid";
  if (next) next.style.display = "grid";
  const lb = document.getElementById("lightbox");
  lb.classList.add("open");
  lb.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}

function closeLightbox() {
  const lb = document.getElementById("lightbox");
  lb.classList.remove("open");
  lb.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
  const prev = document.getElementById("lightboxPrev");
  const next = document.getElementById("lightboxNext");
  if (prev) prev.style.display = "grid";
  if (next) next.style.display = "grid";
}

function showLightboxImage() {
  const item = lbImages[lbIndex];
  const img = document.getElementById("lightboxImg");
  const cap = document.getElementById("lightboxCaption");
  if (!item || !img || !cap) return;
  img.src = item.src;
  img.alt = item.label + " head map";
  img.style.display = "block";
  cap.textContent = item.label;
}

function stepLightbox(dir) {
  lbIndex = (lbIndex + dir + lbImages.length) % lbImages.length;
  showLightboxImage();
}

function openChartLightbox(src, caption) {
  const lb = document.getElementById("lightbox");
  const img = document.getElementById("lightboxImg");
  const cap = document.getElementById("lightboxCaption");
  if (!lb || !img || !cap) return;
  img.src = src;
  img.alt = caption;
  img.style.display = "block";
  cap.textContent = caption;
  const prev = document.getElementById("lightboxPrev");
  const next = document.getElementById("lightboxNext");
  if (prev) prev.style.display = "none";
  if (next) next.style.display = "none";
  lb.classList.add("open");
  lb.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}

/* Wire lightbox controls once the page is ready */
document.addEventListener("DOMContentLoaded", () => {
  const closeBtn = document.getElementById("lightboxClose");
  const prevBtn  = document.getElementById("lightboxPrev");
  const nextBtn  = document.getElementById("lightboxNext");
  const lb = document.getElementById("lightbox");

  if (closeBtn) closeBtn.addEventListener("click", closeLightbox);
  if (prevBtn)  prevBtn.addEventListener("click", () => stepLightbox(-1));
  if (nextBtn)  nextBtn.addEventListener("click", () => stepLightbox(1));
  if (lb) lb.addEventListener("click", (e) => {
    if (e.target.id === "lightbox") closeLightbox();
  });
  document.addEventListener("keydown", (e) => {
    if (!lb || !lb.classList.contains("open")) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") stepLightbox(-1);
    if (e.key === "ArrowRight") stepLightbox(1);
  });
});

init();
