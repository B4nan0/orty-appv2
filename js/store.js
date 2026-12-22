// Stato dell’app salvato nel browser (localStorage). Nessun dato lascia il dispositivo.
import { SEED_LISTINGS, SEED_POSTS, SEED_EVENTS, SEED_PLAN, GRANI, DEFAULT_POS } from "./data.js";

const KEY = "orty-v1";

const fresh = () => ({
  user: null,             // { name, email, phone, lat, lng }
  listings: [],
  chats: [],
  notifications: [],
  wishes: [{ id: "w1", product: "basilico", km: 1 }, { id: "w2", product: "peperone", km: 0.5 }],
  grani: { saldo: 0, mov: [] },
  impact: { kg: 0, scambi: 0 },
  posts: SEED_POSTS,
  events: SEED_EVENTS.map(e => ({ ...e, going: false })),
  plan: SEED_PLAN.map(p => ({ ...p, mine: false })),
  beds: [{ id: "a1", name: "Aiuola A1", obstacle: "poco" }, { id: "a2", name: "Aiuola A2", obstacle: "medio" }],
  measures: [],
  bookings: [],
  settings: { dark: false },
});

export let state = load();

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return Object.assign(fresh(), JSON.parse(raw));
  } catch (e) { /* storage non disponibile: si parte da zero */ }
  return fresh();
}
export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignora */ }
}
export function reset() {
  state = fresh();
  save();
}
export const uid = () => Math.random().toString(36).slice(2, 9);

// posizione in metri -> coordinate
export function offset(lat, lng, dx, dy) {
  return { lat: lat + dy / 111320, lng: lng + dx / (111320 * Math.cos(lat * Math.PI / 180)) };
}
export function distance(a, b) {
  const R = 6371000, r = x => x * Math.PI / 180;
  const dLat = r(b.lat - a.lat), dLng = r(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
export const fmtDist = m => m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1).replace(".", ",")} km`;
export const walkMin = m => Math.max(1, Math.round(m / 80));

export function setPosition(lat, lng) {
  const first = !state.user.lat;
  state.user.lat = lat; state.user.lng = lng;
  if (first || !state.listings.some(l => !l.mine)) {
    state.listings = state.listings.filter(l => l.mine).concat(SEED_LISTINGS.map((s, i) => ({
      id: "s" + i, ...offset(lat, lng, s.dx, s.dy), product: s.product, qty: s.qty, type: s.type,
      owner: s.owner, wants: s.wants, note: s.note, created: Date.now() - i * 3600e3, until: Date.now() + (3 + i) * 86400e3,
    })));
  }
  save();
}
export const me = () => state.user ? { lat: state.user.lat ?? DEFAULT_POS.lat, lng: state.user.lng ?? DEFAULT_POS.lng } : DEFAULT_POS;

// Grani: tetto mensile e scadenza
export function graniThisMonth() {
  const d = new Date(), start = new Date(d.getFullYear(), d.getMonth(), 1).getTime();
  return state.grani.mov.filter(m => m.n > 0 && m.at >= start).reduce((a, m) => a + m.n, 0);
}
export function addGrani(n, why) {
  if (n > 0) n = Math.min(n, Math.max(0, GRANI.maxMese - graniThisMonth()));
  if (n === 0) return 0;
  state.grani.saldo += n;
  state.grani.mov.unshift({ n, why, at: Date.now(), exp: n > 0 ? Date.now() + GRANI.scadenzaMesi * 30 * 86400e3 : null });
  save();
  return n;
}
export function notify(text, link) {
  state.notifications.unshift({ id: uid(), text, link, at: Date.now(), read: false });
  save();
}
export const unread = () => state.notifications.filter(n => !n.read).length;
