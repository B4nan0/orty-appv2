import { VEG, vegSvg } from "./veg.js";

export const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

let toastTimer;
export function toast(text) {
  const t = document.getElementById("toast");
  t.textContent = text;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 2600);
}

// Illustrazione "foto" di un prodotto: ortaggi su un tavolo di legno
export function producePhoto(product, count = 3, label = "") {
  const n = Math.max(1, Math.min(5, count));
  const items = Array.from({ length: n }, (_, i) => {
    const x = 200 + (i - (n - 1) / 2) * 70, y = 105 + (i % 2 ? 12 : -8);
    return `<ellipse cx="${x + 4}" cy="${y + 40}" rx="30" ry="8" fill="#000" opacity=".25"/><g transform="translate(${x - 38} ${y - 38}) scale(1.9)">${VEG[product] || VEG.semi}</g>`;
  }).join("");
  const planks = [1, 2, 3, 4].map(i => `<path d="M0 ${i * 42} H400" stroke="#5A3F2B" stroke-width="2" opacity=".45"/>`).join("");
  return `<svg viewBox="0 0 400 210" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${label || "Illustrazione del prodotto"}" style="width:100%;height:100%;display:block">
    <defs><linearGradient id="wd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A07C5A"/><stop offset="1" stop-color="#6E5038"/></linearGradient>
    <radialGradient id="vg" cx="50%" cy="45%" r="70%"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></radialGradient></defs>
    <rect width="400" height="210" fill="url(#wd)"/>${planks}${items}<rect width="400" height="210" fill="url(#vg)"/></svg>`;
}

export const thumb = (product, photo) => `<div class="thumb">${photo ? `<img src="${photo}" alt="">` : vegSvg(product, 38)}</div>`;

export function timeAgo(ts) {
  const m = Math.round((Date.now() - ts) / 60000);
  if (m < 1) return "ora";
  if (m < 60) return `${m} min fa`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h fa`;
  return `${Math.round(h / 24)} g fa`;
}
export const fmtDate = ts => new Date(ts).toLocaleDateString("it-IT", { day: "numeric", month: "short" });
export const fmtTime = d => d && !isNaN(d) ? d.toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" }) : "—";
export const num = n => String(Math.round(n * 10) / 10).replace(".", ",");
