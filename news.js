async function initNews() {
  try {
    const res = await fetch("services.json");
    const data = await res.json();
    
    // Filter out inactive announcements
    const activeNews = data.announcements.filter(item => item.isActive === true);
    
    const list = document.getElementById("newsList");
    
    if (activeNews.length === 0) {
      list.innerHTML = `<p style="text-align: center; color: var(--muted);">No new updates at this time. Check back soon!</p>`;
      return;
    }

    list.innerHTML = activeNews.map(item => {
      const dateObj = new Date(item.date);
      const formattedDate = dateObj.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
      
      return `
        <article class="card" style="border-left: 4px solid var(--gold); padding: 30px;">
          <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px; flex-wrap: wrap; gap: 10px;">
            <h3 style="font-size: 1.4rem; margin: 0; color: var(--purple-deep);">${item.title}</h3>
            <span style="font-size: .8rem; text-transform: uppercase; letter-spacing: .1em; color: var(--muted); font-weight: 700;">${formattedDate}</span>
          </div>
          <p style="color: var(--ink); line-height: 1.6; margin: 0;">${item.message}</p>
        </article>
      `;
    }).join("");
    
  } catch (err) {
    console.error("Error loading news:", err);
  }
}

initNews();
