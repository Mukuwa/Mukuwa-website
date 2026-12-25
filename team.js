/* team.js — Mukuwa Team Page */
async function initTeam() {
  const res = await fetch("services.json?v=" + Date.now());
  const data = await res.json();
  
  const grid = document.getElementById("fullTeamGrid");
  
  grid.innerHTML = data.team.map((m, i) => `
  <article class="team-card" style="padding: 40px 24px;">
    ${m.image
      ? `<div class="avatar" style="background:none; width: 140px; height: 140px; margin: 0 auto 24px; overflow:hidden; border-radius:50%;">
           <img src="${m.image}?v=${Date.now()}" alt="${m.name}" style="width:100%; height:100%; object-fit:cover;" onerror="this.parentElement.textContent='${m.initials || m.name?.[0] || ''}'; this.parentElement.removeAttribute('style');" />
         </div>`
      : `<div class="avatar" data-tone="${i % 4}" style="width: 140px; height: 140px; font-size: 2.5rem; margin-bottom: 24px;">${m.initials || m.name?.slice(0,2).toUpperCase()}</div>`}
    <h3 class="team-name" style="font-size: 1.6rem;">${m.name}</h3>
    <p class="team-role">${m.role}</p>
    <div class="team-specialties">
      ${(m.specialties || []).map(s => `<span>${s}</span>`).join("")}
    </div>
    ${m.bio ? `<p style="color:var(--muted); font-size:.9rem; margin-top:12px;">${m.bio}</p>` : ""}
  </article>
`).join("");
}

initTeam();
