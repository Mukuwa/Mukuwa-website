async function initGallery() {
  try {
    const res = await fetch("services.json?v=" + Date.now());
    if (!res.ok) throw new Error("Failed to fetch services.json");
    const data = await res.json();

    const stamp = Date.now();

    const tileHTML = (item) => {
      const isVideo = item.kind === "video";
      const imgTag = item.image
        ? `<img src="${item.image}?v=${stamp}" alt="${item.caption || item.label || ''}"
                style="position:absolute; inset:0; width:100%; height:100%; object-fit:cover; z-index:0;"
                onerror="this.style.display='none';" />`
        : "";
      const overlay = `<div style="position:absolute; inset:0; background:linear-gradient(180deg, transparent 35%, rgba(14,11,17,.72) 100%); z-index:1;"></div>`;
      return `
        <article class="tile" data-tone="${item.tone || 'violet'}" style="position:relative;">
          ${imgTag}
          ${overlay}
          ${isVideo ? `<span class="tile-play" style="z-index:2;">▶</span>` : ""}
          <span class="tile-badge" style="z-index:2;">${isVideo ? "Video" : "Photo"}</span>
          <span class="tile-label" style="z-index:2;">${item.label || ""}</span>
          <span class="tile-caption" style="z-index:2;">${item.caption || ""}</span>
        </article>`;
    };

    const html = data.gallery.map(tileHTML).join("");

    // Marquee
    const t1 = document.getElementById("marqueeTrack");
    const t2 = document.getElementById("marqueeTrackDup");
    if (t1) t1.innerHTML = html;
    if (t2) t2.innerHTML = html;

    // Static grid
    const grid = document.getElementById("galleryGrid");
    if (grid) {
      grid.innerHTML = data.gallery.map(item => `
        <article class="guide-card" style="padding: 0; overflow: hidden; border: none; box-shadow: var(--shadow); border-radius: var(--radius);">
          ${tileHTML(item).replace('class="tile"', 'class="tile" style="position:relative; width:100%; height:340px; border-radius:0;"')}
        </article>
      `).join("");
    }
  } catch (err) {
    console.error("Error loading gallery:", err);
    const grid = document.getElementById("galleryGrid");
    if (grid) grid.innerHTML = `<p style="text-align:center; color:var(--muted); grid-column: 1 / -1;">Unable to load gallery at this time.</p>`;
  }
}

initGallery();
