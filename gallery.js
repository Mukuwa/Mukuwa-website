/* ============================================================
   MUKUWA GALLERY — gallery.js (self-contained)
   Photos → lightbox zoom
   Videos → poster + play overlay → iframe modal
   ============================================================ */

const ALLOWED_EMBED_HOSTS = [
  "www.youtube.com","youtube.com","www.youtube-nocookie.com",
  "player.vimeo.com","vimeo.com",
  "iframe.videodelivery.net",
  "www.instagram.com","instagram.com",
  "www.facebook.com","facebook.com",
  "www.tiktok.com","tiktok.com"
];

function isAllowedEmbedUrl(url) {
  try {
    const u = new URL(url);
    const host = u.hostname.toLowerCase();
    if (ALLOWED_EMBED_HOSTS.includes(host)) return true;
    if (host.endsWith(".cloudflarestream.com")) return true;
    if (host.endsWith(".videodelivery.net")) return true;
    return false;
  } catch { return false; }
}

function normalizeEmbedUrl(raw) {
  if (!raw) return "";
  const s = String(raw).trim();
  try {
    const u = new URL(s);
    const host = u.hostname.toLowerCase();

    if (host.endsWith("youtube.com") || host === "youtu.be") {
      const id = u.searchParams.get("v") || u.pathname.split("/").filter(Boolean).pop();
      if (id && /^[A-Za-z0-9_-]{6,}$/.test(id)) return `https://www.youtube.com/embed/${id}`;
    }
    if (host.endsWith("vimeo.com")) {
      if (host === "player.vimeo.com") return s;
      const id = u.pathname.split("/").filter(Boolean).pop();
      if (/^\d+$/.test(id)) return `https://player.vimeo.com/video/${id}`;
    }
    if (host.endsWith("instagram.com")) {
      const m = u.pathname.match(/^\/(p|reel|reels|tv)\/([^/]+)/i);
      if (m) return `https://www.instagram.com/${m[1].toLowerCase()}/${m[2]}/embed`;
    }
    if (host.endsWith("tiktok.com")) {
      const m = u.pathname.match(/\/video\/(\d+)/);
      if (m) return `https://www.tiktok.com/embed/v2/${m[1]}`;
    }
    if (host.endsWith("facebook.com")) {
      const v = u.searchParams.get("v") || (u.pathname.match(/\/videos\/(\d+)/) || [])[1];
      if (v) return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(s)}&show_text=0`;
    }
    if (isAllowedEmbedUrl(s)) return s;
  } catch {}
  return "";
}

let galleryItems = [];
let lbIndex = 0;

function imgSrcFor(item) {
  if (!item.image) return "";
  const sep = item.image.includes("?") ? "&" : "?";
  return `${item.image}${sep}v=${Date.now()}`;
}

function tileHTML(item, idx, context) {
  const isVideo = item.kind === "video";
  const normEmbed = isVideo ? normalizeEmbedUrl(item.embedUrl) : "";
  const hasEmbed = isVideo && normEmbed && isAllowedEmbedUrl(normEmbed);
  const src = imgSrcFor(item);

  const imgTag = src
    ? `<img src="${src}" alt="${(item.caption || item.label || '').replace(/"/g,'')}"
            style="position:absolute; inset:0; width:100%; height:100%; object-fit:cover; z-index:0; pointer-events:none;"
            onerror="this.style.display='none';" />`
    : "";
  const overlay = `<div style="position:absolute; inset:0; background:linear-gradient(180deg, transparent 35%, rgba(14,11,17,.72) 100%); z-index:1; pointer-events:none;"></div>`;
  const play = hasEmbed ? `<span class="tile-play" style="z-index:2; pointer-events:none;">▶</span>` : "";

  let clickAttr = "";
  if (hasEmbed) clickAttr = `onclick="openVideoModal('${normEmbed.replace(/'/g,"%27")}')" style="cursor:pointer;"`;
  else if (src && !isVideo) clickAttr = `onclick="openGalleryLightbox(${idx})" style="cursor:zoom-in;"`;
  else if (src && isVideo) clickAttr = `onclick="openVideoModal('')" style="cursor:pointer;"`;

  const extraStyle = context === "grid" ? "width:100%; height:340px; border-radius:0;" : "";

  return `
    <article class="tile" data-tone="${item.tone || 'violet'}"
             style="position:relative; ${extraStyle}" ${clickAttr}>
      ${imgTag}
      ${overlay}
      ${play}
      <span class="tile-badge" style="z-index:2;">${isVideo ? "Video" : "Photo"}</span>
      <span class="tile-label" style="z-index:2;">${item.label || ""}</span>
      <span class="tile-caption" style="z-index:2;">${item.caption || ""}</span>
    </article>`;
}

async function initGallery() {
  try {
    const res = await fetch("services.json?v=" + Date.now());
    if (!res.ok) throw new Error("services.json HTTP " + res.status);
    const data = await res.json();
    galleryItems = Array.isArray(data.gallery) ? data.gallery : [];

    const marqueeHTML = galleryItems.map((it, i) => tileHTML(it, i, "marquee")).join("");
    const gridHTML = galleryItems.map((it, i) => `
      <article class="guide-card" style="padding:0; overflow:hidden; border:none; box-shadow:var(--shadow); border-radius:var(--radius);">
        ${tileHTML(it, i, "grid")}
      </article>`).join("");

    const t1 = document.getElementById("marqueeTrack");
    const t2 = document.getElementById("marqueeTrackDup");
    const grid = document.getElementById("galleryGrid");
    if (t1) t1.innerHTML = marqueeHTML;
    if (t2) t2.innerHTML = marqueeHTML;
    if (grid) grid.innerHTML = gridHTML;
  } catch (err) {
    console.error("Gallery load error:", err);
    const grid = document.getElementById("galleryGrid");
    if (grid) grid.innerHTML = `<p style="text-align:center; color:var(--muted); grid-column: 1 / -1;">Unable to load gallery at this time.</p>`;
  }
}

/* ---------- Photo lightbox ---------- */
function openGalleryLightbox(idx) {
  const target = galleryItems[idx];
  if (!target || !target.image) return;
  const withImages = galleryItems.filter(g => g.kind !== "video" && g.image);
  lbIndex = withImages.findIndex(g => g.id === target.id);
  if (lbIndex === -1) lbIndex = 0;
  showGalleryLightbox();
  const lb = document.getElementById("lightbox");
  lb.classList.add("open");
  lb.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}
function showGalleryLightbox() {
  const withImages = galleryItems.filter(g => g.kind !== "video" && g.image);
  const item = withImages[lbIndex];
  if (!item) return;
  const img = document.getElementById("lightboxImg");
  const cap = document.getElementById("lightboxCaption");
  img.src = imgSrcFor(item);
  img.alt = item.caption || item.label || "";
  img.style.display = "block";
  cap.textContent = item.caption || item.label || "";
}
function stepGalleryLightbox(dir) {
  const withImages = galleryItems.filter(g => g.kind !== "video" && g.image);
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

/* ---------- Video modal ---------- */
function openVideoModal(rawUrl) {
  const norm = normalizeEmbedUrl(rawUrl);
  if (!norm || !isAllowedEmbedUrl(norm)) {
    alert("This video cannot be played here.");
    return;
  }
  const modal = document.getElementById("videoModal");
  const iframe = document.getElementById("videoModalIframe");
  iframe.src = norm;
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}
function closeVideoModal() {
  const modal = document.getElementById("videoModal");
  const iframe = document.getElementById("videoModalIframe");
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
  iframe.src = "";
  document.body.style.overflow = "";
}

document.addEventListener("DOMContentLoaded", () => {
  initGallery();

  const lbClose = document.getElementById("lightboxClose");
  const lbPrev = document.getElementById("lightboxPrev");
  const lbNext = document.getElementById("lightboxNext");
  const lb = document.getElementById("lightbox");
  if (lbClose) lbClose.onclick = closeGalleryLightbox;
  if (lbPrev) lbPrev.onclick = () => stepGalleryLightbox(-1);
  if (lbNext) lbNext.onclick = () => stepGalleryLightbox(1);
  if (lb) lb.addEventListener("click", (e) => { if (e.target.id === "lightbox") closeGalleryLightbox(); });

  const vmClose = document.getElementById("videoModalClose");
  const vm = document.getElementById("videoModal");
  if (vmClose) vmClose.onclick = closeVideoModal;
  if (vm) vm.addEventListener("click", (e) => { if (e.target.id === "videoModal") closeVideoModal(); });

  document.addEventListener("keydown", (e) => {
    if (vm && vm.classList.contains("open") && e.key === "Escape") closeVideoModal();
    if (lb && lb.classList.contains("open")) {
      if (e.key === "Escape") closeGalleryLightbox();
      if (e.key === "ArrowLeft") stepGalleryLightbox(-1);
      if (e.key === "ArrowRight") stepGalleryLightbox(1);
    }
  });
});
