async function initGallery() {
  try {
    const res = await fetch("services.json");
    const data = await res.json();
    
    console.log("Gallery data loaded:", data.gallery.length, "items");

    const tileHTML = (item) => {
      const isVideo = item.kind === "video";
      return `
        <article class="tile" data-tone="${item.tone}">
          ${isVideo ? `<span class="tile-play">▶</span>` : ""}
          <span class="tile-badge">${isVideo ? "Video" : "Photo"}</span>
          <span class="tile-label">${item.label}</span>
          <span class="tile-caption">${item.caption}</span>
        </article>`;
    };

    const html = data.gallery.map(tileHTML).join("");
    
    document.getElementById("marqueeTrack").innerHTML = html;
    document.getElementById("marqueeTrackDup").innerHTML = html;

    const grid = document.getElementById("galleryGrid");
    if (grid) {
      grid.innerHTML = data.gallery.map((item) => `
        <article class="guide-card" style="padding: 0; overflow: hidden; border: none; box-shadow: var(--shadow);">
          <div class="tile" data-tone="${item.tone}" style="width: 100%; height: 300px; border-radius: 0;">
            ${item.kind === "video" ? `<span class="tile-play">▶</span>` : ""}
            <span class="tile-label">${item.label}</span>
            <span class="tile-caption">${item.caption}</span>
          </div>
        </article>
      `).join("");
    }
  } catch (err) {
    console.error("Error loading gallery:", err);
  }
}

initGallery();
