/* app.js — Mukuwa homepage logic */
const state = {
  data: null,
  styleId: null,
  hairId: 'own',
  selected: { size: null, lengthIndex: null },
};
const money = (n) => `$${n.toLocaleString()}`;

async function init() {
  const res = await fetch('services.json');
  state.data = await res.json();

  state.styleId = state.data.styles[0].id;
  state.hairId = state.data.hairOptions.own.id;

  //renderMarquee();
  renderStyleSelect();
  renderHairOptions();
  renderGrid();
  updateSummary();
  renderTeam();
  //renderSizeGuide(); // ← NEW
 // wireLightbox(); // ← NEW

  renderAnnouncementBanner();
}
const sizeItems = [
  { id: "jumbo", label: "Jumbo", image: "images/jumbo.png" },
  { id: "large", label: "Large", image: "images/large.png" },
  { id: "medium", label: "Medium", image: "images/medium.png" },
  { id: "small", label: "Small", image: "images/small.png" },
  { id: "extra-small", label: "Extra Small", image: "images/extra-small.png" }
];
/* ---------- MARQUEE ---------- */
function tileHTML(item) {
  const isVideo = item.kind === 'video';
  return `
    <article class="tile" data-tone="${item.tone}">
      ${isVideo ? `<span class="tile-play">▶</span>` : ''}
      <span class="tile-badge">${isVideo ? 'Video' : 'Photo'}</span>
      <span class="tile-label">${item.label}</span>
      <span class="tile-caption">${item.caption}</span>
    </article>`;
}
/*function renderMarquee() {
  const html = state.data.gallery.map(tileHTML).join('');
 
   document.getElementById('marqueeTrack').innerHTML = html;
  document.getElementById('marqueeTrackDup').innerHTML = html;

} */

/* ---------- PRICING: styles & hair ---------- */
function renderStyleSelect() {
  const sel = document.getElementById('styleSelect');
  sel.innerHTML = state.data.styles
    .map((s) => `<option value="${s.id}">${s.name}</option>`)
    .join('');
  sel.value = state.styleId;
  sel.addEventListener('change', (e) => {
    state.styleId = e.target.value;
    state.selected = { size: null, lengthIndex: null };
    renderGrid();
    updateSummary();
  });
}

function renderHairOptions() {
  const wrap = document.getElementById('hairOptions');
  wrap.innerHTML = Object.values(state.data.hairOptions)
    .map(
      (h) => `
      <label class="hair-chip ${h.id === state.hairId ? 'active' : ''}">
        <input type="radio" name="hair" value="${h.id}" ${
        h.id === state.hairId ? 'checked' : ''
      } />
        <span>${h.label}</span>
      </label>`
    )
    .join('');
  wrap.querySelectorAll('input[name="hair"]').forEach((input) => {
    input.addEventListener('change', (e) => {
      state.hairId = e.target.value;
      wrap
        .querySelectorAll('.hair-chip')
        .forEach((c) => c.classList.remove('active'));
      e.target.closest('.hair-chip').classList.add('active');
      renderGrid();
      updateSummary();
    });
  });
}

/* ---------- helpers ---------- */
function currentStyle() {
  return state.data.styles.find((s) => s.id === state.styleId);
}
function packLengthForLengthIndex(idx) {
  return idx <= 2 ? 'short' : 'long';
}

function hairCostFor(style, size, lengthIndex) {
  const hair = state.data.hairOptions[state.hairId];
  if (hair.type === 'flat') return hair.fee;
  const packs = style.estimatedPacks?.[size] ?? 0;
  return packs * hair.packs[packLengthForLengthIndex(lengthIndex)];
}
function laborFor(style, size, lengthIndex) {
  return style.laborGrid[size][lengthIndex];
}

/* ---------- MASTER GRID ---------- */
function renderGrid() {
  const { lengths, sizes } = state.data;
  const style = currentStyle();
  const table = document.getElementById('pricingGrid');

  table.querySelector('thead').innerHTML = `
    <tr>
      <th class="corner">Size \\ Length</th>
      ${lengths.map((l) => `<th>${l}</th>`).join('')}
    </tr>`;

  table.querySelector('tbody').innerHTML = sizes
    .map((size) => {
      const cells = lengths
        .map((_, li) => {
          const labor = laborFor(style, size, li);
          const hair = hairCostFor(style, size, li);
          const total = labor + hair;
          const isSel =
            state.selected.size === size && state.selected.lengthIndex === li;
          return `
        <td class="price-cell ${
          isSel ? 'selected' : ''
        }" data-size="${size}" data-li="${li}">
          <span class="labor">${money(labor)}</span>
          ${
            hair > 0
              ? `<span class="total-tag">${money(total)} total</span>`
              : ''
          }
        </td>`;
        })
        .join('');
      return `<tr><th class="row-head">${size}</th>${cells}</tr>`;
    })
    .join('');

  table.querySelectorAll('.price-cell').forEach((cell) => {
    cell.addEventListener('click', () => {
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
  const laborOut = document.getElementById('laborOut');
  const hairOut = document.getElementById('hairOut');
  const totalOut = document.getElementById('totalOut');
  const note = document.getElementById('summaryNote');
  const btn = document.getElementById('bookBtn');

  if (size === null || lengthIndex === null) {
    laborOut.textContent = '—';
    hairOut.textContent = '—';
    totalOut.textContent = '—';
    note.textContent = 'Select a cell in the grid to see your total.';
    btn.classList.add('disabled');
    return;
  }

  const style = currentStyle();
  const labor = laborFor(style, size, lengthIndex);
  const hair = hairCostFor(style, size, lengthIndex);
  const total = labor + hair;

  laborOut.textContent = money(labor);
  hairOut.textContent = hair === 0 ? '$0 (own hair)' : money(hair);
  totalOut.textContent = money(total);
  btn.classList.remove('disabled');

  const h = state.data.hairOptions[state.hairId];
  if (h.type === 'perPack') {
    const packs = style.estimatedPacks[size];
    const type = packLengthForLengthIndex(lengthIndex);
    note.textContent = `≈ ${packs} packs × $${h.packs[type]} (${type}) — final pack count confirmed in person.`;
  } else if (state.hairId === 'straight') {
    note.textContent = 'Flat $25 straight braiding hair fee included.';
  } else {
    note.textContent = 'Bringing your own hair — no extra fee.';
  }

  sessionStorage.setItem(
    'mukuwaSelection',
    JSON.stringify({
      styleId: style.id,
      styleName: style.name,
      size,
      length: state.data.lengths[lengthIndex],
      hairId: state.hairId,
      labor,
      hair,
      total,
    })
  );
}

/* ---------- TEAM ---------- */
function renderTeam() {
  document.getElementById('teamGrid').innerHTML = state.data.team
    .map(
      (m, i) => `
    <article class="team-card">
      <div class="avatar" data-tone="${i % 4}">${m.initials}</div>
      <h3 class="team-name">${m.name}</h3>
      <p class="team-role">${m.role}</p>
      <div class="team-specialties">
        ${m.specialties.map((s) => `<span>${s}</span>`).join('')}
      </div>
    </article>`
    )
    .join('');
}
/* ---------- SIZE GUIDE + LIGHTBOX ---------- */
let sizeItems = [];
let sizeIndex = 0;

function renderSizeGuide() {
  const wrap = document.getElementById("sizeGuide");
  if (!wrap) return; // safety check in case the element is missing

  sizeItems = state.data.sizeGuide || [];
  if (!sizeItems.length) {
    console.warn("No sizeGuide data found in services.json");
    return;
  }

  wrap.innerHTML = sizeItems.map((item, i) => `
    <button class="size-thumb" data-index="${i}" aria-label="View ${item.label} head map">
      <img src="${item.image}" alt="${item.label} head map" loading="lazy"
           onerror="this.onerror=null; this.src=''; this.parentElement.classList.add('img-missing');" />
      <span class="size-label">${item.label}</span>
    </button>
  `).join("");

  // If image fails to load, show a styled fallback instead of a broken icon
  wrap.querySelectorAll(".img-missing").forEach(btn => {
    btn.innerHTML = `
      <div class="css-head-map jumbo-map"></div>
      <span class="size-label">${btn.querySelector('.size-label')?.textContent || ''}</span>
    `;
  });

  wrap.querySelectorAll(".size-thumb").forEach((btn) => {
    btn.addEventListener("click", () => openLightbox(Number(btn.dataset.index)));
  });
}

/*function openLightbox(index) {
  sizeIndex = index;
  updateLightboxContent();
  const lb = document.getElementById('lightbox');
  lb.classList.add('open');
  lb.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
}

function closeLightbox() {
  const lb = document.getElementById('lightbox');
  lb.classList.remove('open');
  lb.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}
function stepLightbox(dir) {
  sizeIndex = (sizeIndex + dir + sizeItems.length) % sizeItems.length;
  updateLightboxContent();
}

function updateLightboxContent() {
  const item = sizeItems[sizeIndex];
  const imgEl = document.getElementById('lightboxImg');
  const fig = document.querySelector('.lightbox-figure');

  // Remove any old placeholders
  const oldPlaceholder = fig.querySelector('.css-head-map');
  if (oldPlaceholder) oldPlaceholder.remove();

  if (item.image) {
    imgEl.style.display = 'block';
    imgEl.src = item.image;
    imgEl.alt = `${item.label} head map`;
  } else {
    imgEl.style.display = 'none';
    // Add CSS placeholder to lightbox
    const placeholder = document.createElement('div');
    placeholder.className = 'css-head-map';
    fig.insertBefore(placeholder, document.getElementById('lightboxCaption'));
  }

  document.getElementById('lightboxCaption').textContent = item.label;
}

function wireLightbox() {
  document
    .getElementById('lightboxClose')
    .addEventListener('click', closeLightbox);
  document
    .getElementById('lightboxPrev')
    .addEventListener('click', () => stepLightbox(-1));
  document
    .getElementById('lightboxNext')
    .addEventListener('click', () => stepLightbox(1));
  document.getElementById('lightbox').addEventListener('click', (e) => {
    if (e.target.id === 'lightbox') closeLightbox();
  });
  document.addEventListener('keydown', (e) => {
    if (!document.getElementById('lightbox').classList.contains('open')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') stepLightbox(-1);
    if (e.key === 'ArrowRight') stepLightbox(1);
  });
}
*/

// Add this function to the bottom of app.js
function renderAnnouncementBanner() {
  // Check if user already dismissed the banner today
  if (localStorage.getItem("mukuwaBannerDismissed") === "true") return;

  const featured = state.data.announcements?.find(a => a.isActive && a.isFeatured);
  if (!featured) return;

  const banner = document.getElementById("announcementBanner");
  document.getElementById("bannerTitle").textContent = featured.title;
  document.getElementById("bannerMessage").textContent = `— ${featured.message}`;
  
  banner.style.display = "block";
  // Small delay to allow CSS transition to work smoothly
  setTimeout(() => banner.classList.add("visible"), 100);

  document.getElementById("closeBanner").addEventListener("click", () => {
    banner.classList.remove("visible");
    setTimeout(() => { banner.style.display = "none"; }, 300);
    // Remember that they dismissed it so it doesn't annoy them on every page load
    localStorage.setItem("mukuwaBannerDismissed", "true");
  });
}
init();
