/* ============================================================
   VIDEO EMBED UTILITIES (frontend)
   ============================================================ */

const ALLOWED_EMBED_HOSTS = [
  "www.youtube.com", "youtube.com", "www.youtube-nocookie.com",
  "player.vimeo.com", "vimeo.com",
  "iframe.videodelivery.net", "customer-*.cloudflarestream.com",
  "www.instagram.com", "instagram.com",
  "www.facebook.com", "facebook.com",
  "www.tiktok.com", "tiktok.com"
];

function isAllowedEmbedUrl(url) {
  try {
    const u = new URL(url);
    const host = u.hostname;
    return ALLOWED_EMBED_HOSTS.some(h => {
      if (h.includes("*")) {
        const rx = new RegExp("^" + h.replace(/\./g, "\\.").replace(/\*/g, "[^.]+") + "$");
        return rx.test(host);
      }
      return host === h;
    });
  } catch { return false; }
}
function openVideoModal(embedUrl) {
  const normalized = normalizeEmbedUrl(embedUrl);
  if (!normalized || !isAllowedEmbedUrl(normalized)) {
    alert("This video cannot be played here.");
    return;
  }
  const modal = document.getElementById("videoModal");
  const iframe = document.getElementById("videoModalIframe");
  iframe.src = normalized;
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}
function closeVideoModal() {
  const modal = document.getElementById("videoModal");
  const iframe = document.getElementById("videoModalIframe");
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
  iframe.src = ""; // stop playback
  document.body.style.overflow = "";
}
document.addEventListener("DOMContentLoaded", () => {
  const modal = document.getElementById("videoModal");
  const closeBtn = document.getElementById("videoModalClose");
  if (closeBtn) closeBtn.onclick = closeVideoModal;
  if (modal) modal.addEventListener("click", (e) => {
    if (e.target.id === "videoModal") closeVideoModal();
  });
  document.addEventListener("keydown", (e) => {
    if (modal && modal.classList.contains("open") && e.key === "Escape") closeVideoModal();
  });
});
function normalizeEmbedUrl(raw) {
  if (!raw) return "";
  const s = String(raw).trim();
  try {
    const u = new URL(s);

    // YouTube
    if (/(youtube\.com|youtu\.be)$/.test(u.hostname) || u.hostname.endsWith(".youtube.com")) {
      const id = u.searchParams.get("v") || u.pathname.split("/").filter(Boolean).pop();
      if (id && /^[A-Za-z0-9_-]{6,}$/.test(id)) {
        return `https://www.youtube.com/embed/${id}`;
      }
    }

    // Vimeo
    if (/(^|\.)vimeo\.com$/.test(u.hostname)) {
      if (/^player\.vimeo\.com$/.test(u.hostname)) return s;
      const id = u.pathname.split("/").filter(Boolean).pop();
      if (/^\d+$/.test(id)) return `https://player.vimeo.com/video/${id}`;
    }

    // Cloudflare Stream (iframe embed or watch URL)
    if (/(^|\.)cloudflarestream\.com$/.test(u.hostname) || /(^|\.)videodelivery\.net$/.test(u.hostname)) {
      return s; // expect an embed URL already
    }

    // Instagram
    if (/(^|\.)instagram\.com$/.test(u.hostname)) {
      const m = u.pathname.match(/^\/(p|reel|reels|tv)\/([^/]+)/i);
      if (m) return `https://www.instagram.com/${m[1].toLowerCase()}/${m[2]}/embed`;
    }

    // TikTok
    if (/(^|\.)tiktok\.com$/.test(u.hostname)) {
      // https://www.tiktok.com/@user/video/1234567890
      const m = u.pathname.match(/\/video\/(\d+)/);
      if (m) return `https://www.tiktok.com/embed/v2/${m[1]}`;
      // short links: vm.tiktok.com/XXXX — cannot normalize client-side without redirect; reject
    }

    // Facebook
    if (/(^|\.)facebook\.com$/.test(u.hostname)) {
      // https://www.facebook.com/watch/?v=1234567890
      const v = u.searchParams.get("v");
      if (v) return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(s)}&show_text=0`;
      // /username/videos/1234567890
      const mv = u.pathname.match(/\/videos\/(\d+)/);
      if (mv) return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(s)}&show_text=0`;
    }

    // Already an embed URL from allowed host
    if (isAllowedEmbedUrl(s)) return s;

  } catch {}
  return "";
}
