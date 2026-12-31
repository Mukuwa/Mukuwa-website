/* ============================================================
   MUKUWA TEAM — team.js
   ============================================================ */

let teamMembers = [];
let teamLbIndex = 0;

function getTeamImgSrc(m) {
  if (!m.image) return "";
  const sep = m.image.includes("?") ? "&" : "?";
  return `${m.image}${sep}v=${Date.now()}`;
}

async function initTeam() {
  try {

     
    const res = await fetch("services.json?v=" + Date.now());
    if (!res.ok) throw new Error("Failed to fetch services.json");
    const data = await res.json();
    teamMembers = data.team || [];

    const grid = document.getElementById("fullTeamGrid") || document.getElementById("teamGrid");
    if (!grid) return;

    grid.innerHTML = teamMembers.map((m, i) => {
      const imgSrc = getTeamImgSrc(m);
      const avatarHTML = imgSrc
        ? `<div class="avatar" style="width:140px; height:140px; margin:0 auto 24px; padding:0; overflow:hidden; border-radius:50%; background:none; cursor:zoom-in;"
                onclick="openTeamLightbox(${i})"
                aria-label="View ${m.name}">
             <img src="${imgSrc}" alt="${m.name}"
                  style="width:100%; height:100%; object-fit:cover;"
                  onerror="this.parentElement.textContent='${(m.initials || m.name?.[0] || '').toUpperCase()}'; this.parentElement.removeAttribute('style');" />
           </div>`
        : `<div class="avatar" data-tone="${i % 4}" style="width:140px; height:140px; font-size:2.5rem; margin:0 auto 24px;">
             ${m.initials || (m.name || "").slice(0,2).toUpperCase()}
           </div>`;

      return `
        <article class="team-card" style="padding: 40px 24px;">
          ${avatarHTML}
          <h3 class="team-name" style="font-size: 1.6rem;">${m.name}</h3>
          <p class="team-role">${m.role || ""}</p>
          <div class="team-specialties" style="margin-bottom: 0;">
            ${(m.specialties || []).map(s => `<span>${s}</span>`).join("")}
          </div>
          ${m.bio ? `<p style="color:var(--muted); font-size:.9rem; margin-top:12px;">${m.bio}</p>` : ""}
        </article>`;
    }).join("");
  } catch (err) {
    console.error("Error loading team:", err);
  }
}

/* ---------- Lightbox ---------- */
function openTeamLightbox(idx) {
  const withImages = teamMembers.filter(m => m.image);
  if (!withImages.length) return;
  const target = teamMembers[idx];
  const realIdx = withImages.findIndex(m => m.id === target.id);
  if (realIdx === -1) return;

  teamLbIndex = realIdx;
  showTeamLightbox();
  const lb = document.getElementById("lightbox");
  lb.classList.add("open");
  lb.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}

function showTeamLightbox() {
  const withImages = teamMembers.filter(m => m.image);
  const m = withImages[teamLbIndex];
  if (!m) return;
  const img = document.getElementById("lightboxImg");
  const cap = document.getElementById("lightboxCaption");
  img.src = getTeamImgSrc(m);
  img.alt = m.name;
  img.style.display = "block";
  cap.textContent = `${m.name}${m.role ? " — " + m.role : ""}`;
}

function stepTeamLightbox(dir) {
  const withImages = teamMembers.filter(m => m.image);
  if (!withImages.length) return;
  teamLbIndex = (teamLbIndex + dir + withImages.length) % withImages.length;
  showTeamLightbox();
}

function closeTeamLightbox() {
  const lb = document.getElementById("lightbox");
  lb.classList.remove("open");
  lb.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}

document.addEventListener("DOMContentLoaded", () => {
  initTeam();

  const closeBtn = document.getElementById("lightboxClose");
  const prevBtn  = document.getElementById("lightboxPrev");
  const nextBtn  = document.getElementById("lightboxNext");
  const lb = document.getElementById("lightbox");

  if (closeBtn) closeBtn.onclick = closeTeamLightbox;
  if (prevBtn)  prevBtn.onclick  = () => stepTeamLightbox(-1);
  if (nextBtn)  nextBtn.onclick  = () => stepTeamLightbox(1);
  if (lb) lb.addEventListener("click", (e) => {
    if (e.target.id === "lightbox") closeTeamLightbox();
  });
  document.addEventListener("keydown", (e) => {
    if (!lb || !lb.classList.contains("open")) return;
    if (e.key === "Escape") closeTeamLightbox();
    if (e.key === "ArrowLeft") stepTeamLightbox(-1);
    if (e.key === "ArrowRight") stepTeamLightbox(1);
  });
});
