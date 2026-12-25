async function initGallery() {
  try {
    const res = await fetch("services.json?v=" + Date.now());
    if (!res.ok) throw new Error("Failed to fetch services.json");
    const data = await res.json();

    const tileHTML = (item) => {
  const isVideo = item.kind === "video";
  const imgTag = item.image
    ? `<img src="${item.image}?v=${Date.now()}" alt="${item.caption}" style="position:absolute; inset:0; width:100%; height:100%; object-fit:cover; z-index:-1;" onerror="this.style.display='none';" />`
    : "";
  return `
    <article class="tile" data-tone="${item.tone || 'violet'}">
      ${imgTag}
      ${isVideo ? `<span class="tile-play">▶</span>` : ""}
      <span class="tile-badge">${isVideo ? "Video" : "Photo"}</span>
      <span class="tile-label">${item.label || ""}</span>
      <span class="tile-caption">${item.caption || ""}</span>
    </article>`;
};

    const html = data.gallery.map(tileHTML).join("");
    
    const track1 = document.getElementById("marqueeTrack");
    const track2 = document.getElementById("marqueeTrackDup");
    
    if (track1 && track2) {
      track1.innerHTML = html;
      track2.innerHTML = html;
    }

    const grid = document.getElementById("galleryGrid");
    if (grid) {
      grid.innerHTML = data.gallery.map((item) => `
        <article class="guide-card" style="padding: 0; overflow: hidden; border: none; box-shadow: var(--shadow); border-radius: var(--radius);">
          <div class="tile" data-tone="${item.tone || 'violet'}" style="width: 100%; height: 100%; min-height: 320px; border-radius: 0;">
            ${item.kind === "video" ? `<span class="tile-play">▶</span>` : ""}
            <span class="tile-label">${item.label || ""}</span>
            <span class="tile-caption">${item.caption || ""}</span>
          </div>
        </article>
      `).join("");
    }
  } catch (err) {
    console.error("Error loading gallery:", err);
    document.getElementById("galleryGrid").innerHTML = `<p style="text-align: center; color: var(--muted); grid-column: 1 / -1;">Unable to load gallery at this time.</p>`;
  }
}

initGallery();
