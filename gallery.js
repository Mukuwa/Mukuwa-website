/* ============================================================
   MUKUWA GALLERY — gallery.js
   ============================================================ */

let galleryItems = [];
let lbIndex = 0;

function getImageSrc(item) {
  if (!item.image) return "";
  const sep = item.image.includes("?") ? "&" : "?";
  return `${item.image}${sep}v=${Date.now()}`;
}

/* ---------- Render tiles ---------- */
/*function tileHTML(item, idx, context) {
  const isVideo = item.kind === "video";
  const imgSrc = getImageSrc(item);
  const imgTag = imgSrc
    ? `<img src="${imgSrc}" alt="${item.caption || item.label || ''}"
            style="position:absolute; inset:0; width:100%; height:100%; object-fit:cover; z-index:0; pointer-events:none;"
            onerror="this.style.display='none';" />`
    : "";
  const overlay = `<div style="position:absolute; inset:0; background:linear-gradient(180deg, transparent 35%, rgba(14,11,17,.72) 100%); z-index:1; pointer-events:none;"></div>`;
  const clickable = imgSrc ? `onclick="openGalleryLightbox(${idx})"` : "";
  const cursor = imgSrc ? "cursor:zoom-in;" : "";
  const extraStyle = context === "grid"
    ? "width:100%; height:340px; border-radius:0;"
    : "";

  return `
    <article class="tile" data-tone="${item.tone || 'violet'}"
             style="position:relative; ${extraStyle} ${cursor}" ${clickable}>
      ${imgTag}
      ${overlay}
      ${isVideo ? `<span class="tile-play" style="z-index:2;">▶</span>` : ""}
      <span class="tile-badge" style="z-index:2;">${isVideo ? "Video" : "Photo"}</span>
      <span class="tile-label" style="z-index:2;">${item.label || ""}</span>
      <span class="tile-caption" style="z-index:2;">${item.caption || ""}</span>
    </article>`;
}*/
function tileHTML(item, idx, context) {
  const isVideo = item.kind === "video";
  const hasEmbed = isVideo && item.embedUrl && isAllowedEmbedUrl(normalizeEmbedUrl(item.embedUrl));
  const imgSrc = item.image
    ? `${item.image}${item.image.includes("?") ? "&" : "?"}v=${Date.now()}`
    : "";

  const imgTag = imgSrc
    ? `<img src="${imgSrc}" alt="${item.caption || item.label || ''}"
            style="position:absolute; inset:0; width:100%; height:100%; object-fit:cover; z-index:0; pointer-events:none;"
            onerror="this.style.display='none';" />`
    : "";

  const overlay = `<div style="position:absolute; inset:0; background:linear-gradient(180deg, transparent 35%, rgba(14,11,17,.72) 100%); z-index:1; pointer-events:none;"></div>`;

  const playBadge = hasEmbed
    ? `<span class="tile-play" style="z-index:2; pointer-events:none;">▶</span>`
    : "";

  const clickable = (isVideo && hasEmbed)
    ? `onclick="openVideoModal('${String(item.embedUrl).replace(/'/g, "\\'")}')" style="cursor:pointer;"`
    : (imgSrc
       ? `onclick="openGalleryLightbox(${idx})" style="cursor:zoom-in;"`
       : "");

  const extraStyle = context === "grid" ? "width:100%; height:340px; border-radius:0;" : "";

  return `
    <article class="tile" data-tone="${item.tone || 'violet'}"
             style="position:relative; ${extraStyle}" ${clickable}>
      ${imgTag}
      ${overlay}
      ${playBadge}
      <span class="tile-badge" style="z-index:2;">${isVideo ? "Video" : "Photo"}</span>
      <span class="tile-label" style="z-index:2;">${item.label || ""}</span>
      <span class="tile-caption" style="z-index:2;">${item.caption || ""}</span>
    </article>`;
}
/* ---------- Load + populate ---------- */
async function initGallery() {
  try {
    const res = await fetch("services.json?v=" + Date.now());
    if (!res.ok) throw new Error("Failed to fetch services.json");
    const data = await res.json();
    galleryItems = data.gallery || [];

    const marqueeHTML = galleryItems.map((item, i) => tileHTML(item, i, "marquee")).join("");
    const gridHTML    = galleryItems.map((item, i) => `
      <article class="guide-card" style="padding:0; overflow:hidden; border:none; box-shadow:var(--shadow); border-radius:var(--radius);">
        ${tileHTML(item, i, "grid")}
      </article>`).join("");

    const t1 = document.getElementById("marqueeTrack");
    const t2 = document.getElementById("marqueeTrackDup");
    const grid = document.getElementById("galleryGrid");
    if (t1) t1.innerHTML = marqueeHTML;
    if (t2) t2.innerHTML = marqueeHTML;
    if (grid) grid.innerHTML = gridHTML;
  } catch (err) {
    console.error("Error loading gallery:", err);
    const grid = document.getElementById("galleryGrid");
    if (grid) grid.innerHTML = `<p style="text-align:center; color:var(--muted); grid-column: 1 / -1;">Unable to load gallery at this time.</p>`;
  }
}

/* ---------- Lightbox ---------- */
function openGalleryLightbox(idx) {
  const withImages = galleryItems.filter(g => g.image);
  if (!withImages.length) return;
  const target = galleryItems[idx];
  const realIdx = withImages.findIndex(g => g.id === target.id);
  if (realIdx === -1) return;

  lbIndex = realIdx;
  showGalleryLightbox();
  const lb = document.getElementById("lightbox");
  lb.classList.add("open");
  lb.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}

function showGalleryLightbox() {
  const withImages = galleryItems.filter(g => g.image);
  const item = withImages[lbIndex];
  if (!item) return;
  const img = document.getElementById("lightboxImg");
  const cap = document.getElementById("lightboxCaption");
  img.src = getImageSrc(item);
  img.alt = item.caption || item.label || "Gallery photo";
  img.style.display = "block";
  cap.textContent = item.caption || item.label || "";
}

function stepGalleryLightbox(dir) {
  const withImages = galleryItems.filter(g => g.image);
  if (!withImages.length) return;
  lbIndex = (lbIndex + dir + withImages.length) % withImages.length;
  showGalleryLightbox();
}

function closeGalleryLightbox() {
  const lb = document.getElementById("lightbox");
  lb.classList.remove("open");
  lb.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}

document.addEventListener("DOMContentLoaded", () => {
  initGallery();

  const closeBtn = document.getElementById("lightboxClose");
  const prevBtn  = document.getElementById("lightboxPrev");
  const nextBtn  = document.getElementById("lightboxNext");
  const lb = document.getElementById("lightbox");

  if (closeBtn) closeBtn.onclick = closeGalleryLightbox;
  if (prevBtn)  prevBtn.onclick  = () => stepGalleryLightbox(-1);
  if (nextBtn)  nextBtn.onclick  = () => stepGalleryLightbox(1);
  if (lb) lb.addEventListener("click", (e) => {
    if (e.target.id === "lightbox") closeGalleryLightbox();
  });
  document.addEventListener("keydown", (e) => {
    if (!lb || !lb.classList.contains("open")) return;
    if (e.key === "Escape") closeGalleryLightbox();
    if (e.key === "ArrowLeft") stepGalleryLightbox(-1);
    if (e.key === "ArrowRight") stepGalleryLightbox(1);
  });
});
