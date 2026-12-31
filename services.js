/* ============================================================
   MUKUWA SERVICES PAGE — services.js
   ============================================================ */
const state = {
  data: null,
  styleId: null,
  hairId: "own",
  selected: { size: null, lengthIndex: null }
};
const money = (n) => `$${n.toLocaleString()}`;

async function init() {
  try {
    const res = await fetch("services.json?v=" + Date.now());
    if (!res.ok) throw new Error("services.json load failed");
    state.data = await res.json();
  } catch (err) {
    console.error("Fatal: could not load services.json", err);
    return;
  }

  state.styleId = state.data.styles[0].id;
  state.hairId = state.data.hairOptions?.own?.id || "own";

  if (document.getElementById("styleSelect")) renderStyleSelect();
  if (document.getElementById("hairOptions")) renderHairOptions();
  if (document.getElementById("pricingGrid")) renderGrid();
  if (document.getElementById("summary")) updateSummary();
}

function renderStyleSelect() {
  const sel = document.getElementById("styleSelect");
  sel.innerHTML = state.data.styles
    .map((s) => `<option value="${s.id}">${s.name}</option>`)
    .join("");
  sel.value = state.styleId;
  sel.addEventListener("change", (e) => {
    state.styleId = e.target.value;
    state.selected = { size: null, lengthIndex: null };
    renderGrid();
    updateSummary();
  });
}

function renderHairOptions() {
  const wrap = document.getElementById("hairOptions");
  if (!state.data.hairOptions) return;
  wrap.innerHTML = Object.values(state.data.hairOptions)
    .map((h) => `
      <label class="hair-chip ${h.id === state.hairId ? "active" : ""}">
        <input type="radio" name="hair" value="${h.id}" ${h.id === state.hairId ? "checked" : ""} />
        <span>${h.label}</span>
      </label>`)
    .join("");
  wrap.querySelectorAll('input[name="hair"]').forEach((input) => {
    input.addEventListener("change", (e) => {
      state.hairId = e.target.value;
      wrap.querySelectorAll(".hair-chip").forEach((c) => c.classList.remove("active"));
      e.target.closest(".hair-chip").classList.add("active");
      renderGrid();
      updateSummary();
    });
  });
}

function currentStyle() {
  return state.data.styles.find((s) => s.id === state.styleId);
}
function packLengthForLengthIndex(idx) { return idx <= 2 ? "short" : "long"; }
function hairCostFor(style, size, lengthIndex) {
  const hair = state.data.hairOptions[state.hairId];
  if (!hair) return 0;
  if (hair.type === "flat") return hair.fee;
  const packs = style.estimatedPacks?.[size] ?? 0;
  return packs * (hair.packs?.[packLengthForLengthIndex(lengthIndex)] ?? 0);
}
function laborFor(style, size, lengthIndex) {
  return style.laborGrid?.[size]?.[lengthIndex] ?? 0;
}

function renderGrid() {
  const table = document.getElementById("pricingGrid");
  if (!table) return;

  const { lengths, sizes } = state.data;
  const style = currentStyle();
  if (!style) return;

  table.querySelector("thead").innerHTML = `
    <tr>
      <th class="corner">Size \\ Length</th>
      ${lengths.map((l) => `<th>${l}</th>`).join("")}
    </tr>`;

  table.querySelector("tbody").innerHTML = sizes.map((size) => {
    const cells = lengths.map((_, li) => {
      const labor = laborFor(style, size, li);
      const hair = hairCostFor(style, size, li);
      const total = labor + hair;
      const isSel = state.selected.size === size && state.selected.lengthIndex === li;
      return `
        <td class="price-cell ${isSel ? "selected" : ""}" data-size="${size}" data-li="${li}">
          <span class="labor">${money(labor)}</span>
          ${hair > 0 ? `<span class="total-tag">${money(total)} total</span>` : ""}
        </td>`;
    }).join("");
    return `<tr><th class="row-head">${size}</th>${cells}</tr>`;
  }).join("");

  table.querySelectorAll(".price-cell").forEach((cell) => {
    cell.addEventListener("click", () => {
      state.selected.size = cell.dataset.size;
      state.selected.lengthIndex = Number(cell.dataset.li);
      renderGrid();
      updateSummary();
    });
  });
}

function updateSummary() {
  const { size, lengthIndex } = state.selected;
  const laborOut = document.getElementById("laborOut");
  const hairOut = document.getElementById("hairOut");
  const totalOut = document.getElementById("totalOut");
  const note = document.getElementById("summaryNote");
  const btn = document.getElementById("bookBtn");

  if (!laborOut || !hairOut || !totalOut || !note || !btn) return;

  if (size === null || lengthIndex === null) {
    laborOut.textContent = "—";
    hairOut.textContent = "—";
    totalOut.textContent = "—";
    note.textContent = "Select a cell in the grid to see your total.";
    btn.classList.add("disabled");
    return;
  }

  const style = currentStyle();
  const labor = laborFor(style, size, lengthIndex);
  const hair = hairCostFor(style, size, lengthIndex);
  const total = labor + hair;

  laborOut.textContent = money(labor);
  hairOut.textContent = hair === 0 ? "$0 (own hair)" : money(hair);
  totalOut.textContent = money(total);
  btn.classList.remove("disabled");

  const h = state.data.hairOptions[state.hairId];
  if (h?.type === "perPack") {
    const packs = style.estimatedPacks?.[size] ?? 0;
    const type = packLengthForLengthIndex(lengthIndex);
    note.textContent = `≈ ${packs} packs × $${h.packs[type]} (${type}) — final pack count confirmed in person.`;
  } else if (state.hairId === "straight") {
    note.textContent = "Flat $25 straight braiding hair fee included.";
  } else {
    note.textContent = "Bringing your own hair — no extra fee.";
  }

  sessionStorage.setItem("mukuwaSelection", JSON.stringify({
    styleId: style.id, styleName: style.name,
    size, length: state.data.lengths[lengthIndex],
    hairId: state.hairId, labor, hair, total
  }));
}

init();
