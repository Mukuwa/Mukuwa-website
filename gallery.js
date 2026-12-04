/* gallery.js */
async function initGallery() {
  const res = await fetch("services.json");
  const data = await res.json();
  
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
  
  // Build the scrolling marquee
  document.getElementById("marqueeTrack").innerHTML = html;
  document.getElementById("marqueeTrackDup").innerHTML = html;

  // Optional: Build a static grid below the marquee
  const grid = document.getElementById("galleryGrid");
  if (grid) {
    grid.innerHTML = data.gallery.map((item, i) => `
      <article class="guide-card" style="padding: 0; overflow: hidden; border: none; box-shadow: var(--shadow);">
        <div class="tile" data-tone="${item.tone}" style="width: 100%; height: 300px; border-radius: 0;">
          ${item.kind === "video" ? `<span class="tile-play">▶</span>` : ""}
          <span class="tile-label">${item.label}</span>
          <span class="tile-caption">${item.caption}</span>
        </div>
      </article>
    `).join("");
  }
}

initGallery();
