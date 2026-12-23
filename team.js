/* team.js — Mukuwa Team Page */
async function initTeam() {
  const res = await fetch("services.json?v=" + Date.now());
  const data = await res.json();
  
  const grid = document.getElementById("fullTeamGrid");
  
  grid.innerHTML = data.team.map((m, i) => `
    <article class="team-card" style="padding: 40px 24px;">
      <div class="avatar" data-tone="${i % 4}" style="width: 140px; height: 140px; font-size: 2.5rem; margin-bottom: 24px;">
        ${m.initials}
      </div>
      <h3 class="team-name" style="font-size: 1.6rem;">${m.name}</h3>
      <p class="team-role">${m.role}</p>
      <div class="team-specialties" style="margin-bottom: 24px;">
        ${m.specialties.map((s) => `<span>${s}</span>`).join("")}
      </div>
     
    </article>
  `).join("");
}

initTeam();
