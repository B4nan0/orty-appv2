// ORTY – app mobile dimostrativa (PWA). Tutto gira nel browser: nessun server.
import { state, save, reset, uid, distance, fmtDist, walkMin, setPosition, me, addGrani, graniThisMonth, notify, unread, offset } from "./store.js";
import { PRODUCTS, productName, productUnit, GRANI, NEIGHBOURS, TOOLS, SUN_CLASSES, sunClass, OBSTACLES, DEFAULT_POS } from "./data.js";
import { vegSvg } from "./veg.js";
import { esc, toast, producePhoto, thumb, timeAgo, fmtDate, fmtTime, num } from "./ui.js";

// ---------- icone dell’interfaccia ----------
const I = {
  map: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Z M9 4v14 M15 6v14"/>',
  people: '<circle cx="9" cy="8" r="3.2"/><path d="M3 19c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5"/><circle cx="17" cy="9" r="2.5"/><path d="M15.5 13.7c3 .2 5.5 2.2 5.5 5.3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  leaf: '<path d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14Z M5 19l7-7"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/>',
  chat: '<path d="M4 5h16v11H9l-5 4V5Z"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4l2-2Z M10 20a2 2 0 0 0 4 0"/>',
  back: '<path d="M15 5 8 12l7 7"/>',
};
const icon = (k, s = 22) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[k]}</svg>`;

// ---------- stato temporaneo dell’interfaccia ----------
const ui = { filter: "tutti", near: false, q: "", ctab: "bacheca", month: new Date().getMonth(), stars: 5, draft: {}, photo: null, pubType: "dono", pubProduct: "pomodoro", pubWants: [], days: 3, slot: "" };
let map = null;

// ---------- routing ----------
const go = h => { location.hash = h; };
window.addEventListener("hashchange", render);
window.addEventListener("load", () => {
  applyTheme();
  render();
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
});

function applyTheme() { document.documentElement.dataset.theme = state.settings.dark ? "dark" : "light"; }

const PUBLIC = ["welcome", "login", "signup", "verify", "forgot"];

function render() {
  const parts = (location.hash.replace(/^#\/?/, "") || "").split("/");
  let [page, a, b] = parts;
  if (!state.user && !PUBLIC.includes(page)) page = "welcome";
  else if (state.user && PUBLIC.includes(page)) page = "map";
  else if (state.user && state.user.lat == null && page !== "location") page = "location";
  if (!page) page = "map";
  const view = (SCREENS[page] || SCREENS.map)(a, b);
  if (map) { map.remove(); map = null; }
  const tabs = view.tabs ? tabbar(view.tab) : "";
  document.getElementById("app").innerHTML = view.html + tabs;
  window.scrollTo(0, 0);
  view.after && view.after();
}

function tabbar(on) {
  const t = [["map", "Mappa", "map"], ["community", "Community", "people"], ["publish", "Pubblica", "plus"], ["garden", "Orto", "leaf"], ["profile", "Profilo", "user"]];
  return `<nav class="tabbar" aria-label="Sezioni">${t.map(([h, l, ic]) => `<a href="#/${h}" class="${h === on ? "on" : ""} ${h === "publish" ? "plus" : ""}" ${h === on ? 'aria-current="page"' : ""}><span class="ic">${icon(ic, h === "publish" ? 26 : 22)}</span>${l}</a>`).join("")}</nav>`;
}
const top = (title, backTo, right = "") => `<header class="topbar"><a class="iconbtn" href="${backTo}" aria-label="Indietro">${icon("back")}</a><h2>${title}</h2>${right}</header>`;

// ---------- utilità di dominio ----------
const listing = id => state.listings.find(l => l.id === id);
const myListings = () => state.listings.filter(l => l.mine && !l.closed);
const activeListings = () => state.listings.filter(l => !l.closed && l.until > Date.now());
const wishMatch = l => !l.mine && state.wishes.some(w => w.product === l.product && distance(me(), l) <= w.km * 1000);
const chatFor = lid => state.chats.find(c => c.listingId === lid && c.status !== "chiusa" && c.status !== "rifiutata");
const initial = n => (n || "?").trim()[0].toUpperCase();
const qtyLabel = l => `${num(l.qty)} ${productUnit(l.product)}`;
const kgOf = l => productUnit(l.product) === "kg" ? l.qty : 0;

function sunHours(month, obstacleId) {
  const { lat, lng } = me();
  const d = new Date(new Date().getFullYear(), month, 15, 12);
  let day = 12;
  if (window.SunCalc) {
    const t = SunCalc.getTimes(d, lat, lng);
    if (!isNaN(t.sunrise) && !isNaN(t.sunset)) day = (t.sunset - t.sunrise) / 3600e3;
  }
  // stima prudente: le prime e le ultime ore di sole sono basse e spesso schermate
  const direct = Math.max(0, day - 2.5);
  const loss = (OBSTACLES.find(o => o.id === obstacleId) || OBSTACLES[0]).loss;
  return Math.max(0, direct * (1 - loss));
}

// =====================================================================
const SCREENS = {
  // ---------------- accesso ----------------
  welcome: () => ({ html: `<main class="welcome">
    <div class="row between"><span class="logo">ORTY</span><span class="muted small">IT</span></div>
    <div class="art" role="img" aria-label="Illustrazione di ortaggi">${["insalata", "pomodoro", "zucchina", "carota", "basilico"].map(k => vegSvg(k, 58)).join("")}</div>
    <h1>Scambia l’orto con i tuoi vicini</h1>
    <p class="muted">Doni e baratti di frutta e verdura a pochi passi da casa. Niente denaro: chi dona guadagna Grani da usare negli strumenti condivisi del quartiere.</p>
    <div style="flex:1"></div>
    <a class="btn block" href="#/signup">Crea un account</a>
    <a class="btn ghost block" href="#/login">Ho già un account</a>
  </main>` }),

  login: () => ({ html: `${top("Accedi", "#/welcome")}<form class="screen no-tabs" data-form="login">
    <h1>Bentornato</h1>
    <label class="field">Email o telefono<input class="input" name="id" required autocomplete="username"></label>
    <label class="field">Password<input class="input" name="pw" type="password" required autocomplete="current-password"></label>
    <a href="#/forgot" class="small">Password dimenticata?</a>
    <button class="btn block">Accedi</button>
    <p class="muted small" style="text-align:center">Nuovo su ORTY? <a href="#/signup">Crea un account</a></p>
  </form>` }),

  forgot: () => ({ html: `${top("Password", "#/login")}<form class="screen no-tabs" data-form="forgot">
    <h1>Recupera la password</h1><p class="muted">Inserisci email o telefono: ti mandiamo un link per crearne una nuova.</p>
    <label class="field">Email o telefono<input class="input" name="id" required></label>
    <button class="btn block">Invia il link</button></form>` }),

  signup: () => ({ html: `${top("Registrati", "#/welcome")}<form class="screen no-tabs" data-form="signup">
    <h1>Crea un account</h1>
    <label class="field">Nome<input class="input" name="name" required autocomplete="given-name"></label>
    <label class="field">Email<input class="input" name="email" type="email" required autocomplete="email"></label>
    <label class="field">Telefono<input class="input" name="phone" type="tel" autocomplete="tel"></label>
    <label class="field">Password<input class="input" name="pw" type="password" minlength="6" required autocomplete="new-password"></label>
    <label class="check"><input type="checkbox" name="rules" required> Accetto le regole: su ORTY solo dono e baratto, nessuna vendita.</label>
    <button class="btn block">Continua</button></form>` }),

  verify: () => ({ html: `${top("Verifica", "#/signup")}<form class="screen no-tabs" data-form="verify">
    <h1>Inserisci il codice</h1>
    <p class="muted">Lo abbiamo inviato a ${esc(ui.draft.email || "")}.</p>
    <div class="card small">Versione dimostrativa: il codice è <b>${ui.draft.code || "—"}</b></div>
    <input class="input" name="code" inputmode="numeric" maxlength="6" placeholder="6 cifre" required style="text-align:center;font-size:22px;letter-spacing:6px">
    <button class="btn block">Verifica</button></form>` }),

  location: () => ({ html: `${top("Posizione", state.user && state.user.lat != null ? "#/settings" : "#/welcome")}<main class="screen no-tabs">
    <h1>Dov’è il tuo orto?</h1>
    <p class="muted">La posizione precisa serve a calcolare sole, ombra e distanze a piedi. I vicini vedono solo la zona, non il tuo indirizzo.</p>
    <button class="btn block" data-act="geo">Usa la mia posizione</button>
    <p class="muted small" style="text-align:center">oppure tocca la mappa nel punto del tuo orto</p>
    <div id="pickmap"></div>
    <button class="btn ghost block" data-act="pickdone" id="pickdone" disabled>Conferma questo punto</button>
  </main>`, after() {
    const c = state.user.lat != null ? me() : DEFAULT_POS;
    map = makeMap("pickmap", c, 15);
    if (!map) return;
    let mk = null;
    map.on("click", e => {
      ui.pick = e.latlng;
      if (mk) mk.setLatLng(e.latlng); else mk = L.marker(e.latlng, { icon: L.divIcon({ className: "", html: '<div class="me-dot"></div>', iconSize: [18, 18] }) }).addTo(map);
      document.getElementById("pickdone").disabled = false;
    });
  } }),

  // ---------------- mappa ----------------
  map: () => {
    const pos = me();
    let ls = activeListings().filter(l => !l.mine);
    if (ui.filter !== "tutti") ls = ls.filter(l => l.type === ui.filter);
    if (ui.near) ls = ls.filter(l => distance(pos, l) <= 500);
    if (ui.q) ls = ls.filter(l => productName(l.product).toLowerCase().includes(ui.q.toLowerCase()));
    ls.sort((x, y) => distance(pos, x) - distance(pos, y));
    const nUnreadChats = state.chats.filter(c => c.unread).length;
    return { tabs: true, tab: "map", html: `<header class="topbar"><span class="logo">ORTY</span><div class="row">
      <a class="iconbtn" href="#/chats" aria-label="Scambi e chat">${icon("chat", 20)}${nUnreadChats ? `<span class="badge">${nUnreadChats}</span>` : ""}</a>
      <a class="iconbtn" href="#/notifications" aria-label="Notifiche">${icon("bell", 20)}${unread() ? `<span class="badge">${unread()}</span>` : ""}</a></div></header>
    <main class="screen">
      <input class="input" type="search" placeholder="Cerca pomodori, fragole…" value="${esc(ui.q)}" data-input="q" aria-label="Cerca">
      <div class="chips" role="group" aria-label="Filtri">
        ${[["tutti", "Tutti"], ["dono", "Dono"], ["baratto", "Baratto"]].map(([k, t]) => `<button class="chip ${ui.filter === k ? "on" : ""}" data-act="filter" data-v="${k}">${k === "dono" ? '<i class="dot" style="background:#4F7F3A"></i>' : k === "baratto" ? '<i class="dot" style="background:#E9A83B"></i>' : ""}${t}</button>`).join("")}
        <button class="chip ${ui.near ? "on" : ""}" data-act="near">Entro 500 m</button>
      </div>
      <div id="map"></div>
      <div class="row between"><h3>Vicino a te</h3><span class="muted small">${ls.length} annunci</span></div>
      <div class="list">${ls.map(l => listingItem(l, pos)).join("") || '<p class="empty">Nessun annuncio con questi filtri.</p>'}</div>
    </main>`, after() {
      map = makeMap("map", pos, 16);
      if (!map) return;
      L.marker([pos.lat, pos.lng], { icon: L.divIcon({ className: "", html: '<div class="me-dot"></div>', iconSize: [18, 18] }), title: "Tu" }).addTo(map);
      ls.forEach(l => {
        const color = l.type === "dono" ? "#4F7F3A" : "#E9A83B";
        L.marker([l.lat, l.lng], { title: productName(l.product), icon: L.divIcon({ className: "", iconSize: [38, 46], iconAnchor: [19, 44], html: `<div class="pin"><div class="head" style="background:${color}"></div><div class="ico">${vegSvg(l.product, 22)}</div></div>` }) })
          .addTo(map).on("click", () => go("#/listing/" + l.id));
      });
    } };
  },

  listing: id => {
    const l = listing(id);
    if (!l) return SCREENS.map();
    const d = distance(me(), l);
    const chat = chatFor(l.id);
    const wants = (l.wants || []).map(w => `<span class="chip">${vegSvg(w, 16)}${productName(w)}</span>`).join("");
    let actions;
    if (l.mine) actions = `<p class="card small">Questo è il tuo annuncio. Le richieste dei vicini arrivano in Scambi.</p><button class="btn ghost block" data-act="withdraw" data-id="${l.id}">Ritira l’annuncio</button>`;
    else if (chat) actions = `<a class="btn block" href="#/chat/${chat.id}">Apri la chat</a>`;
    else actions = `<a class="btn block" href="#/propose/${l.id}">${l.type === "dono" ? "Chiedi il ritiro" : "Proponi un baratto"}</a>`;
    return { tabs: true, tab: "map", html: `${top(productName(l.product), "#/map")}<main class="screen">
      <div class="hero">${l.photo ? `<img src="${l.photo}" alt="Foto di ${productName(l.product)}">` : producePhoto(l.product, Math.ceil(l.qty) + 1, productName(l.product))}</div>
      <div class="row between"><h1>${productName(l.product)}, ${qtyLabel(l)}</h1></div>
      <div class="row" style="flex-wrap:wrap"><span class="tag ${l.type}">${l.type === "dono" ? "Dono" : "Baratto"}</span><span class="muted small">${l.mine ? "Il tuo orto" : `${fmtDist(d)} · ${walkMin(d)} min a piedi`} · fino al ${fmtDate(l.until)}</span>${wishMatch(l) ? '<span class="tag grani">★ Nei tuoi desideri</span>' : ""}</div>
      ${l.mine ? "" : `<div class="row"><div class="avatar sm">${initial(l.owner)}</div><div><b>${esc(l.owner)}</b><div class="muted small">★ 4,8 · vicino di quartiere</div></div></div>`}
      ${l.note ? `<p>${esc(l.note)}</p>` : ""}
      ${l.type === "baratto" && wants ? `<div class="col"><span class="muted small">Cerca in cambio</span><div class="chips">${wants}</div></div>` : ""}
      ${l.type === "dono" && !l.mine ? `<p class="muted small">A ritiro confermato, ${esc(l.owner)} riceverà ${Math.max(0, Math.floor(kgOf(l)))} Grani: un grazie per il dono.</p>` : ""}
      ${actions}
    </main>` };
  },

  propose: id => {
    const l = listing(id);
    if (!l) return SCREENS.map();
    const dono = l.type === "dono";
    const mine = myListings();
    const slots = ["Oggi 18:00", "Domani 10:00", "Sabato 10:00"];
    ui.slot = ui.slot || slots[0];
    return { tabs: false, html: `${top(dono ? "Chiedi il ritiro" : "Proponi un baratto", "#/listing/" + id)}<form class="screen no-tabs" data-form="propose" data-id="${id}">
      <div class="item">${thumb(l.product, l.photo)}<div class="grow"><div class="title">${productName(l.product)}, ${qtyLabel(l)}</div><div class="sub">${dono ? "Dono" : "Baratto"} · ${esc(l.owner)}</div></div></div>
      ${dono ? "" : `<label class="field">Cosa offri in cambio
        <select class="input" name="offer">${(mine.length ? mine.map(m => `<option value="L:${m.id}">${productName(m.product)}, ${qtyLabel(m)} (tuo annuncio)</option>`).join("") : "")}
        ${PRODUCTS.map(p => `<option value="P:${p.id}" ${(l.wants || [])[0] === p.id ? "selected" : ""}>${p.name}</option>`).join("")}</select></label>
        <label class="field">Quantità che offri<input class="input" name="oqty" type="number" min="0.5" step="0.5" value="1"></label>`}
      <div class="col"><span class="muted small" style="font-weight:600">Quando passi?</span><div class="chips">${slots.map(s => `<button type="button" class="chip ${ui.slot === s ? "on" : ""}" data-act="slot" data-v="${s}">${s}</button>`).join("")}</div></div>
      <label class="field">Messaggio<textarea class="input" name="msg" placeholder="Ciao ${esc(l.owner.split(" ")[0])}!"></textarea></label>
      <button class="btn block">${dono ? "Chiedi il ritiro" : "Invia la proposta"}</button>
    </form>` };
  },

  // ---------------- scambi e chat ----------------
  chats: () => {
    const cs = [...state.chats].sort((a, b) => b.updated - a.updated);
    const label = { proposta: "Proposta in attesa", accettata: "Accettata · ritiro da fare", conclusa: "Concluso", rifiutata: "Rifiutata", chiusa: "Chiusa" };
    return { tabs: true, tab: "map", html: `${top("Scambi", "#/map")}<main class="screen"><div class="list">
      ${cs.map(c => { const l = listing(c.listingId) || {}; return `<a class="item" href="#/chat/${c.id}">${thumb(l.product, l.photo)}<div class="grow"><div class="title">${esc(c.with)}${c.unread ? ' <span class="tag dono">nuovo</span>' : ""}</div><div class="sub">${productName(l.product)} · ${c.kind === "dono" ? "Dono" : "Baratto"} · ${label[c.status]}</div></div><span class="muted small">${timeAgo(c.updated)}</span></a>`; }).join("") || '<p class="empty">Nessuno scambio ancora. Apri un annuncio dalla mappa per iniziare.</p>'}
    </div></main>` };
  },

  chat: id => {
    const c = state.chats.find(x => x.id === id);
    if (!c) return SCREENS.chats();
    c.unread = false; save();
    const l = listing(c.listingId) || {};
    let box = "";
    if (c.status === "proposta" && c.incoming) box = `<div class="card col"><b>${esc(c.with)} vorrebbe ${productName(l.product)}, ${qtyLabel(l)}</b><div class="grid2"><button class="btn small" data-act="accept" data-id="${c.id}">Accetta</button><button class="btn small ghost" data-act="decline" data-id="${c.id}">Rifiuta</button></div></div>`;
    else if (c.status === "proposta") box = `<div class="card small">In attesa della risposta di ${esc(c.with)}…</div>`;
    else if (c.status === "accettata") box = `<div class="card col"><b>Lo scambio è avvenuto?</b><span class="muted small">Ritiro: ${esc(c.slot || "da fissare")}. Conferma dopo l’incontro e valuta ${esc(c.with.split(" ")[0])}.</span>
      <div class="stars" role="radiogroup" aria-label="Valutazione">${[1, 2, 3, 4, 5].map(n => `<span data-act="star" data-v="${n}" role="radio" aria-checked="${n === ui.stars}" aria-label="${n} stelle">${n <= ui.stars ? "★" : "☆"}</span>`).join("")}</div>
      <button class="btn block" data-act="done" data-id="${c.id}">Confermo lo scambio</button></div>`;
    else if (c.status === "conclusa") box = `<div class="card small">✓ Scambio concluso${c.graniEarned ? ` · hai ricevuto <b>${c.graniEarned} Grani</b>` : ""}.</div>`;
    return { tabs: false, html: `${top(esc(c.with), "#/chats")}<main class="screen no-tabs" style="padding-bottom:96px">
      <div class="item">${thumb(l.product, l.photo)}<div class="grow"><div class="title">${productName(l.product)}, ${l.product ? qtyLabel(l) : ""}</div><div class="sub">${c.kind === "dono" ? "Dono" : "Baratto"}${c.offer ? ` · in cambio: ${esc(c.offer)}` : ""}</div></div></div>
      ${box}
      <div class="msgs">${c.msgs.map(m => `<div class="msg ${m.from === "me" ? "me" : m.from === "sys" ? "sys" : ""}">${esc(m.text)}</div>`).join("")}</div>
    </main>
    <form class="composer" data-form="msg" data-id="${c.id}"><input class="input" name="t" placeholder="Scrivi un messaggio…" autocomplete="off" aria-label="Messaggio"><button class="btn small">Invia</button></form>` };
  },

  // ---------------- pubblica ----------------
  publish: () => {
    const pf = ui.pub || {};
    const until = pf.until || new Date(Date.now() + 4 * 86400e3).toISOString().slice(0, 10);
    return { tabs: true, tab: "publish", html: `<header class="topbar"><h2>Nuovo annuncio</h2></header><form class="screen" data-form="publish">
      <label class="hero" style="cursor:pointer;position:relative" aria-label="Aggiungi una foto">
        ${ui.photo ? `<img src="${ui.photo}" alt="Anteprima della foto">` : `<div class="col" style="align-items:center;color:#F6F1E7">${vegSvg(ui.pubProduct, 64)}<b>Scatta o scegli una foto</b></div>`}
        <input type="file" accept="image/*" capture="environment" data-input="photo" style="position:absolute;opacity:0;inset:0">
      </label>
      <div class="col"><span class="muted small" style="font-weight:600">Prodotto</span><div class="chips">${PRODUCTS.map(p => `<button type="button" class="chip ${ui.pubProduct === p.id ? "on" : ""}" data-act="pubprod" data-v="${p.id}">${vegSvg(p.id, 16)}${p.name}</button>`).join("")}</div></div>
      <label class="field">Quantità (${productUnit(ui.pubProduct)})<input class="input" name="qty" type="number" min="0.5" step="0.5" value="${esc(pf.qty || 2)}" required></label>
      <div class="seg" role="group" aria-label="Tipo di scambio"><button type="button" class="${ui.pubType === "dono" ? "on" : ""}" data-act="pubtype" data-v="dono">Dono</button><button type="button" class="${ui.pubType === "baratto" ? "on" : ""}" data-act="pubtype" data-v="baratto">Baratto</button></div>
      ${ui.pubType === "baratto" ? `<div class="col"><span class="muted small" style="font-weight:600">Cosa cerchi in cambio</span><div class="chips">${PRODUCTS.filter(p => p.id !== ui.pubProduct).map(p => `<button type="button" class="chip ${ui.pubWants.includes(p.id) ? "on" : ""}" data-act="pubwant" data-v="${p.id}">${vegSvg(p.id, 16)}${p.name}</button>`).join("")}</div></div>` : `<p class="muted small">Con il dono ricevi ${GRANI.perKgDono} Grano per ogni kg, quando chi riceve conferma il ritiro.</p>`}
      <label class="field">Disponibile fino al<input class="input" name="until" type="date" value="${until}" required></label>
      <label class="field">Note e ritiro<textarea class="input" name="note" placeholder="Es. raccolti oggi, ritiro al cancello">${esc(pf.note || "")}</textarea></label>
      <div class="card col"><b>Dichiarazione di provenienza</b>
        <label class="check"><input type="checkbox" required> Coltivato nel mio orto, per uso familiare</label>
        <label class="check"><input type="checkbox" required> Prodotto fresco e non trasformato, senza trattamenti non consentiti</label>
        <label class="check"><input type="checkbox" required> Solo dono o baratto, nessuna vendita</label></div>
      <button class="btn block">Pubblica</button>
    </form>` };
  },

  // ---------------- community ----------------
  community: tab => {
    if (tab) ui.ctab = tab;
    const seg = `<div class="seg">${[["bacheca", "Bacheca"], ["eventi", "Eventi"], ["piano", "Piano colturale"]].map(([k, t]) => `<button class="${ui.ctab === k ? "on" : ""}" data-act="ctab" data-v="${k}">${t}</button>`).join("")}</div>`;
    let body = "";
    if (ui.ctab === "bacheca") body = `<a class="btn block" href="#/newpost">＋ Nuovo post</a><div class="list">${state.posts.map(p => `<a class="item" href="#/post/${p.id}">${thumb(p.icon)}<div class="grow"><div class="title">${esc(p.title)}</div><div class="sub">${esc(p.cat)} · ${esc(p.author)} · ${p.replies.length} risposte</div></div></a>`).join("")}</div>`;
    if (ui.ctab === "eventi") body = `<div class="list">${state.events.map(e => `<div class="item"><div class="thumb" style="background:var(--verde);color:#fff;flex-direction:column;font-size:12px"><b style="font-size:16px">${e.date.split(" ")[0]}</b>${e.date.split(" ")[1]}</div><div class="grow"><div class="title">${esc(e.title)}</div><div class="sub">${e.day} ${e.date} · ${e.time}<br>${esc(e.place)} · ${e.people + (e.going ? 1 : 0)} partecipanti</div></div><button class="btn small ${e.going ? "ghost" : ""}" data-act="going" data-id="${e.id}">${e.going ? "Ci sarò ✓" : "Partecipo"}</button></div>`).join("")}</div>`;
    if (ui.ctab === "piano") {
      const best = state.beds.map(b => ({ b, h: sunHours(5, b.obstacle) })).sort((x, y) => y.h - x.h)[0];
      body = `<p class="muted">Primavera nel quartiere: chi coltiva cosa, per non piantare tutti le stesse cose.</p><div class="list">${state.plan.map(p => {
        const have = p.have + (p.mine ? 1 : 0), pct = Math.min(100, have / p.need * 100);
        const fits = best && sunClass(best.h).crops.includes(p.product);
        return `<div class="card col"><div class="row">${vegSvg(p.product, 30)}<div class="grow"><b>${productName(p.product)}</b><div class="muted small">${have} orti su ${p.need} necessari${have >= p.need ? " · bastano" : ` · ne servono ${p.need - have}`}</div></div><button class="btn small ${p.mine ? "ghost" : ""}" data-act="plan" data-v="${p.product}">${p.mine ? "Coltivo io ✓" : "Coltivo io"}</button></div>
        <div class="bar"><i style="width:${pct}%;background:${have >= p.need ? "#4F7F3A" : "#E9A83B"}"></i></div>
        ${best ? `<span class="small ${fits ? "" : "muted"}">${fits ? `Adatto a ${esc(best.b.name)} (${num(best.h)} h di sole a giugno)` : "Le tue aiuole potrebbero avere poco sole per questa coltura"}</span>` : ""}</div>`;
      }).join("")}</div>`;
    }
    return { tabs: true, tab: "community", html: `<header class="topbar"><h2>Community</h2></header><main class="screen">${seg}${body}</main>` };
  },

  newpost: () => ({ tabs: false, html: `${top("Nuovo post", "#/community")}<form class="screen no-tabs" data-form="post">
    <label class="field">Tipo<select class="input" name="cat"><option>Domanda</option><option>Consiglio</option><option>Avviso</option></select></label>
    <label class="field">Titolo<input class="input" name="title" required maxlength="80"></label>
    <label class="field">Messaggio<textarea class="input" name="body" required></textarea></label>
    <label class="field">Ortaggio<select class="input" name="icon">${PRODUCTS.map(p => `<option value="${p.id}">${p.name}</option>`).join("")}</select></label>
    <button class="btn block">Pubblica</button></form>` }),

  post: id => {
    const p = state.posts.find(x => x.id === id);
    if (!p) return SCREENS.community();
    return { tabs: false, html: `${top(esc(p.cat), "#/community")}<main class="screen no-tabs" style="padding-bottom:96px">
      <div class="row">${vegSvg(p.icon, 40)}<div><h2>${esc(p.title)}</h2><span class="muted small">${esc(p.author)}</span></div></div>
      <p>${esc(p.body)}</p>
      <h3>Risposte</h3>
      <div class="list">${p.replies.map(r => `<div class="item"><div class="avatar sm">${initial(r.author)}</div><div class="grow"><div class="title">${esc(r.author)}</div><div>${esc(r.text)}</div></div></div>`).join("") || '<p class="muted">Nessuna risposta ancora.</p>'}</div>
    </main><form class="composer" data-form="reply" data-id="${p.id}"><input class="input" name="t" placeholder="Rispondi…" aria-label="Risposta"><button class="btn small">Invia</button></form>` };
  },

  // ---------------- il mio orto ----------------
  garden: () => {
    const { lat, lng } = me();
    const now = new Date();
    let sunInfo = '<p class="muted small">Calcolo del sole non disponibile.</p>';
    if (window.SunCalc) {
      const t = SunCalc.getTimes(now, lat, lng);
      const alt = SunCalc.getPosition(t.solarNoon, lat, lng).altitude * 180 / Math.PI;
      sunInfo = `<div class="grid2 small"><div>🌅 Alba <b>${fmtTime(t.sunrise)}</b></div><div>🌇 Tramonto <b>${fmtTime(t.sunset)}</b></div><div>☀️ Mezzogiorno solare <b>${fmtTime(t.solarNoon)}</b></div><div>📐 Sole a ${Math.round(alt)}° sull’orizzonte</div></div>`;
    }
    const months = "GFMAMGLASOND".split("");
    return { tabs: true, tab: "garden", html: `<header class="topbar"><h2>Il mio orto</h2></header><main class="screen">
      <div class="card col"><b>Il sole oggi nel tuo orto</b>${sunInfo}</div>
      <div class="col"><span class="muted small" style="font-weight:600">Mese</span><div class="chips">${months.map((m, i) => `<button class="chip ${ui.month === i ? "on" : ""}" data-act="month" data-v="${i}" aria-label="${new Date(2026, i, 1).toLocaleDateString("it-IT", { month: "long" })}">${m}</button>`).join("")}</div></div>
      <div class="list">${state.beds.map(b => { const h = sunHours(ui.month, b.obstacle), c = sunClass(h); return `<a class="item" href="#/bed/${b.id}"><div class="thumb" style="background:${c.color}"><b style="color:#2B2A26">${num(h)} h</b></div><div class="grow"><div class="title">${esc(b.name)}</div><div class="sub">${c.name} · ${(OBSTACLES.find(o => o.id === b.obstacle) || {}).name}</div></div><div class="row" style="gap:2px">${c.crops.slice(0, 3).map(k => vegSvg(k, 22)).join("")}</div></a>`; }).join("")}</div>
      <form class="card col" data-form="bed"><b>Aggiungi un’aiuola</b>
        <input class="input" name="name" placeholder="Es. Aiuola lungo la siepe" required>
        <select class="input" name="obstacle">${OBSTACLES.map(o => `<option value="${o.id}">${o.name}</option>`).join("")}</select>
        <button class="btn small">Aggiungi</button></form>
      <div class="grid2"><a class="btn ghost" href="#/soil">Mappa dei suoli</a><a class="btn ghost" href="#/tools">Cassetta attrezzi</a></div>
      <p class="muted small">Le ore di sole sono una stima: durata del giorno nel tuo punto (SunCalc) meno le ore basse sull’orizzonte e gli ostacoli che indichi. Il calcolo delle ombre reali (ShadeMap) e la scansione con la fotocamera sono i prossimi passi.</p>
    </main>` };
  },

  bed: id => {
    const b = state.beds.find(x => x.id === id);
    if (!b) return SCREENS.garden();
    const hs = Array.from({ length: 12 }, (_, i) => sunHours(i, b.obstacle));
    const h = hs[ui.month], c = sunClass(h);
    return { tabs: true, tab: "garden", html: `${top(esc(b.name), "#/garden")}<main class="screen">
      <div class="card col"><div class="row between"><b>${num(h)} h di sole diretto stimate</b><span class="tag" style="background:${c.color};color:#2B2A26">${c.name}</span></div>
      <div class="months" aria-label="Ore di sole per mese">${hs.map((v, i) => { const cc = sunClass(v); return `<div class="${i === ui.month ? "on" : ""}" title="${num(v)} h"><span style="height:${Math.max(4, v / 12 * 90)}px;background:${cc.color}"></span>${"GFMAMGLASOND"[i]}</div>`; }).join("")}</div>
      <div class="row small" style="flex-wrap:wrap;gap:12px">${SUN_CLASSES.map(s => `<span class="row" style="gap:5px"><i class="sw" style="background:${s.color}"></i>${s.name}</span>`).join("")}</div></div>
      <div class="card col"><b>Cosa coltivare qui</b><div class="chips">${c.crops.map(k => `<span class="chip">${vegSvg(k, 16)}${productName(k)}</span>`).join("") || '<span class="muted">Poco sole per gli ortaggi</span>'}</div><span class="muted small">${c.extra}</span></div>
      <label class="field">Ostacoli intorno<select class="input" data-input="obstacle" data-id="${b.id}">${OBSTACLES.map(o => `<option value="${o.id}" ${o.id === b.obstacle ? "selected" : ""}>${o.name}</option>`).join("")}</select></label>
      <button class="btn ghost block" data-act="delbed" data-id="${b.id}">Elimina l’aiuola</button>
    </main>` };
  },

  soil: () => ({ tabs: true, tab: "garden", html: `${top("Mappa dei suoli", "#/garden")}<main class="screen">
    <div id="map"></div>
    <div class="row small" style="gap:6px"><span>acido</span><span style="flex:1;height:8px;border-radius:4px;background:linear-gradient(90deg,#D9583B,#E9A83B,#A9CF6E,#6FA8C9)"></span><span>basico</span></div>
    <form class="card col" data-form="measure"><b>Registra una misura (+${GRANI.misura} Grani)</b>
      <select class="input" name="bed">${state.beds.map(b => `<option value="${b.id}">${esc(b.name)}</option>`).join("")}</select>
      <div class="grid2"><label class="field">pH<input class="input" name="ph" type="number" min="3" max="10" step="0.1" value="6.5" required></label><label class="field">Umidità %<input class="input" name="hum" type="number" min="0" max="100" value="35"></label></div>
      <label class="field">Azoto · fosforo · potassio<select class="input" name="npk"><option>medio · basso · alto</option><option>basso · basso · medio</option><option>alto · medio · medio</option><option>non misurato</option></select></label>
      <label class="field">Strumento<select class="input" name="tool">${TOOLS.slice(0, 2).map(t => `<option>${t.name}</option>`).join("")}<option>Kit personale</option></select></label>
      <button class="btn">Salva la misura</button></form>
    <div class="list">${state.measures.map(m => `<div class="item"><div class="thumb" style="background:${phColor(m.ph)}"><b>${num(m.ph)}</b></div><div class="grow"><div class="title">pH ${num(m.ph)} · ${esc(m.bedName)}</div><div class="sub">${fmtDate(m.at)} · umidità ${m.hum}% · ${esc(m.tool)}</div></div></div>`).join("")}</div>
  </main>`, after() {
    const pos = me();
    map = makeMap("map", pos, 16);
    if (!map) return;
    const pts = state.measures.map(m => ({ ...pos, ph: m.ph })).concat([[-180, 120, 6.2], [150, 200, 7.0], [220, -140, 5.4], [-260, -90, 7.8], [60, -260, 6.9]].map(([dx, dy, ph]) => ({ ...offset(pos.lat, pos.lng, dx, dy), ph })));
    pts.forEach(p => L.circleMarker([p.lat, p.lng], { radius: 13, color: "#fff", weight: 2, fillColor: phColor(p.ph), fillOpacity: .9 }).bindTooltip("pH " + num(p.ph), { permanent: true, direction: "center", className: "" }).addTo(map));
  } }),

  tools: () => ({ tabs: true, tab: "garden", html: `${top("Cassetta degli attrezzi", "#/garden", `<span class="tag grani">${state.grani.saldo} Grani</span>`)}<main class="screen">
    <p class="muted">Strumenti condivisi del quartiere. Si prenotano con i Grani guadagnati donando.</p>
    <div class="list">${TOOLS.map(t => `<a class="item" href="#/tool/${t.id}"><div class="thumb" style="font-size:24px">🧰</div><div class="grow"><div class="title">${t.name}</div><div class="sub">${t.use} · ${t.cost} Grani · ${t.busy ? "in prestito" : "disponibile"}</div></div></a>`).join("")}</div>
    ${state.bookings.length ? `<h3>Le tue prenotazioni</h3><div class="list">${state.bookings.map(bk => `<div class="item"><div class="grow"><div class="title">${esc(bk.tool)}</div><div class="sub">Codice <b>${bk.code}</b> · ${bk.days} giorni · ritiro da ${esc(bk.keeper)}</div></div></div>`).join("")}</div>` : ""}
  </main>` }),

  tool: id => {
    const t = TOOLS.find(x => x.id === id);
    if (!t) return SCREENS.tools();
    const ok = !t.busy && state.grani.saldo >= t.cost;
    return { tabs: true, tab: "garden", html: `${top(t.name, "#/tools")}<main class="screen">
      <div class="card col"><b>${t.name}</b><span class="muted">${t.use}</span><span>Custode: <b>${esc(t.keeper)}</b></span><span>Costo: <b>${t.cost} Grani</b> per ${ui.days} giorni</span></div>
      <div class="col"><span class="muted small" style="font-weight:600">Per quanti giorni?</span><div class="chips">${[1, 3, 7].map(d => `<button class="chip ${ui.days === d ? "on" : ""}" data-act="days" data-v="${d}">${d} ${d === 1 ? "giorno" : "giorni"}</button>`).join("")}</div></div>
      ${t.busy ? '<p class="card small">In prestito in questo momento: riprova tra qualche giorno.</p>' : state.grani.saldo < t.cost ? `<p class="card small">Ti servono ${t.cost} Grani, ne hai ${state.grani.saldo}. Dona le tue eccedenze per guadagnarne.</p>` : ""}
      <button class="btn block" data-act="book" data-id="${t.id}" ${ok ? "" : "disabled"}>Prenota con i Grani</button>
      <p class="muted small">Dopo l’uso registra la misura nella mappa dei suoli: vale ${GRANI.misura} Grani e aiuta tutto il quartiere.</p>
    </main>` };
  },

  // ---------------- profilo ----------------
  profile: () => ({ tabs: true, tab: "profile", html: `<header class="topbar"><h2>Profilo</h2><a class="iconbtn" href="#/settings" aria-label="Impostazioni">⚙︎</a></header><main class="screen">
    <div class="row"><div class="avatar">${initial(state.user.name)}</div><div><h2>${esc(state.user.name)}</h2><span class="muted small">${esc(state.user.email)}</span></div></div>
    <div class="card grid2" style="grid-template-columns:repeat(3,1fr)"><div class="stat"><b>${state.grani.saldo}</b><span class="muted small">Grani</span></div><div class="stat"><b>${num(state.impact.kg)} kg</b><span class="muted small">salvati</span></div><div class="stat"><b>${state.impact.scambi}</b><span class="muted small">scambi</span></div></div>
    <div class="list">
      <a class="item" href="#/grani"><div class="grow"><div class="title">Grani e movimenti</div><div class="sub">${graniThisMonth()} di ${GRANI.maxMese} questo mese</div></div>›</a>
      <a class="item" href="#/mine"><div class="grow"><div class="title">I miei annunci</div><div class="sub">${myListings().length} attivi</div></div>›</a>
      <a class="item" href="#/chats"><div class="grow"><div class="title">Scambi</div><div class="sub">${state.chats.length} conversazioni</div></div>›</a>
      <a class="item" href="#/wishes"><div class="grow"><div class="title">Lista dei desideri</div><div class="sub">${state.wishes.map(w => productName(w.product)).join(", ") || "vuota"}</div></div>›</a>
      <a class="item" href="#/notifications"><div class="grow"><div class="title">Notifiche</div><div class="sub">${unread()} da leggere</div></div>›</a>
      <a class="item" href="#/settings"><div class="grow"><div class="title">Impostazioni</div><div class="sub">Posizione, tema, dati</div></div>›</a>
    </div>
    <button class="btn ghost block" data-act="logout">Esci dall’account</button>
  </main>` }),

  grani: () => ({ tabs: true, tab: "profile", html: `${top("Grani", "#/profile")}<main class="screen">
    <div class="card col"><span class="big">${state.grani.saldo} Grani</span><span class="muted">${graniThisMonth()} di ${GRANI.maxMese} guadagnati questo mese · scadono dopo ${GRANI.scadenzaMesi} mesi</span></div>
    <div class="card col small"><b>Come funzionano</b>
      <span>+${GRANI.perKgDono} per ogni kg donato, quando chi riceve conferma</span><span>+${GRANI.misura} per ogni misura del suolo condivisa</span>
      <span>I baratti non danno Grani: entrambi ricevono già qualcosa</span><span>Non si comprano, non diventano denaro e non servono a ottenere ortaggi</span></div>
    <h3>Movimenti</h3>
    <div class="list">${state.grani.mov.map(m => `<div class="item"><div class="grow"><div class="title">${m.n > 0 ? "+" : ""}${m.n} · ${esc(m.why)}</div><div class="sub">${fmtDate(m.at)}</div></div></div>`).join("") || '<p class="empty">Nessun movimento. Pubblica un dono per guadagnare i primi Grani.</p>'}</div>
    <a class="btn ghost block" href="#/tools">Usali nella cassetta degli attrezzi</a>
  </main>` }),

  mine: () => ({ tabs: true, tab: "profile", html: `${top("I miei annunci", "#/profile")}<main class="screen"><div class="list">${myListings().map(l => listingItem(l)).join("") || '<p class="empty">Nessun annuncio attivo.</p>'}</div><a class="btn block" href="#/publish">＋ Nuovo annuncio</a></main>` }),

  wishes: () => ({ tabs: true, tab: "profile", html: `${top("Lista dei desideri", "#/profile")}<main class="screen">
    <p class="muted">Ti avvisiamo quando un vicino pubblica ciò che cerchi.</p>
    <div class="list">${state.wishes.map(w => `<div class="item">${thumb(w.product)}<div class="grow"><div class="title">${productName(w.product)}</div><div class="sub">entro ${num(w.km)} km</div></div><button class="btn small ghost" data-act="delwish" data-id="${w.id}">Togli</button></div>`).join("")}</div>
    <form class="card col" data-form="wish"><b>Aggiungi un desiderio</b><select class="input" name="product">${PRODUCTS.map(p => `<option value="${p.id}">${p.name}</option>`).join("")}</select>
      <select class="input" name="km"><option value="0.5">entro 500 m</option><option value="1" selected>entro 1 km</option><option value="2">entro 2 km</option></select><button class="btn small">Aggiungi</button></form>
  </main>` }),

  notifications: () => {
    const html = `${top("Notifiche", "#/map")}<main class="screen"><div class="list">${state.notifications.map(n => `<a class="item" href="${n.link || "#/map"}"><div class="grow"><div class="title">${esc(n.text)}</div><div class="sub">${timeAgo(n.at)}</div></div>${n.read ? "" : '<span class="tag dono">nuova</span>'}</a>`).join("") || '<p class="empty">Nessuna notifica.</p>'}</div></main>`;
    state.notifications.forEach(n => n.read = true); save();
    return { tabs: true, tab: "profile", html };
  },

  settings: () => ({ tabs: true, tab: "profile", html: `${top("Impostazioni", "#/profile")}<main class="screen">
    <form class="card col" data-form="name"><label class="field">Nome<input class="input" name="name" value="${esc(state.user.name)}" required></label><button class="btn small">Salva</button></form>
    <label class="card row between"><span><b>Tema scuro</b></span><input type="checkbox" data-input="dark" ${state.settings.dark ? "checked" : ""} style="width:22px;height:22px;accent-color:var(--verde)"></label>
    <a class="item" href="#/location"><div class="grow"><div class="title">Posizione dell’orto</div><div class="sub">${num(me().lat)}, ${num(me().lng)}</div></div>›</a>
    <div class="card col small"><b>I tuoi dati</b><span class="muted">In questa versione dimostrativa tutto resta salvato solo in questo browser.</span><button class="btn small danger" data-act="reset">Cancella tutti i dati</button></div>
    <button class="btn ghost block" data-act="logout">Esci dall’account</button>
  </main>` }),
};

// ---------- pezzi riusati ----------
function listingItem(l, pos = me()) {
  const d = distance(pos, l);
  return `<a class="item" href="#/listing/${l.id}">${thumb(l.product, l.photo)}<div class="grow"><div class="title">${productName(l.product)}, ${qtyLabel(l)} ${wishMatch(l) ? '<span class="tag grani">★</span>' : ""}</div><div class="sub"><span class="tag ${l.type}">${l.type === "dono" ? "Dono" : "Baratto"}</span> ${l.mine ? "tuo annuncio" : `${fmtDist(d)} · ${esc(l.owner)}`}</div></div></a>`;
}
function phColor(ph) { return ph < 5.8 ? "#D9583B" : ph < 6.4 ? "#E9A83B" : ph < 7.4 ? "#A9CF6E" : "#6FA8C9"; }

function makeMap(id, c, zoom) {
  const el = document.getElementById(id);
  if (!el) return null;
  if (!window.L) { el.innerHTML = '<div class="map-fallback">Mappa non disponibile in questo momento. Gli annunci restano nella lista qui sotto.</div>'; return null; }
  const m = L.map(el, { zoomControl: true, attributionControl: true }).setView([c.lat, c.lng], zoom);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" }).addTo(m);
  return m;
}

function newChat(l, kind, extra = {}) {
  const c = { id: uid(), listingId: l.id, with: extra.with || l.owner, kind, status: "proposta", incoming: !!extra.incoming, iAmGiver: !!extra.incoming, offer: extra.offer || "", slot: extra.slot || "", msgs: extra.msgs || [], updated: Date.now() };
  state.chats.push(c); save();
  return c;
}
function later(ms, fn) { setTimeout(() => { fn(); save(); render(); }, ms); }

async function hash(s) {
  try {
    const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
    return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
  } catch (e) { return s.length + ":" + s.split("").reverse().join(""); }
}

// ---------- azioni ----------
const ACT = {
  filter: d => { ui.filter = d.v; render(); },
  near: () => { ui.near = !ui.near; render(); },
  slot: d => { ui.slot = d.v; document.querySelectorAll('[data-act="slot"]').forEach(b => b.classList.toggle("on", b.dataset.v === d.v)); },
  star: d => { ui.stars = +d.v; render(); },
  ctab: d => { ui.ctab = d.v; go("#/community/" + d.v); },
  month: d => { ui.month = +d.v; render(); },
  days: d => { ui.days = +d.v; render(); },
  pubprod: d => { keepPub(); ui.pubProduct = d.v; ui.pubWants = ui.pubWants.filter(w => w !== d.v); render(); },
  pubtype: d => { keepPub(); ui.pubType = d.v; render(); },
  pubwant: d => { keepPub(); ui.pubWants = ui.pubWants.includes(d.v) ? ui.pubWants.filter(w => w !== d.v) : [...ui.pubWants, d.v]; render(); },
  geo: () => {
    if (!navigator.geolocation) return toast("Posizione non disponibile: tocca la mappa.");
    navigator.geolocation.getCurrentPosition(p => { setPosition(p.coords.latitude, p.coords.longitude); afterLocation(); },
      () => toast("Non riesco a leggere la posizione: tocca la mappa."), { enableHighAccuracy: true, timeout: 10000 });
  },
  pickdone: () => { if (ui.pick) { setPosition(ui.pick.lat, ui.pick.lng); afterLocation(); } },
  withdraw: d => { const l = listing(d.id); l.closed = true; save(); toast("Annuncio ritirato"); go("#/mine"); },
  accept: d => { const c = state.chats.find(x => x.id === d.id); c.status = "accettata"; c.msgs.push({ from: "me", text: "Va bene! Ci vediamo " + (c.slot || "al cancello") + "." }); c.updated = Date.now(); save(); render(); },
  decline: d => { const c = state.chats.find(x => x.id === d.id); c.status = "rifiutata"; c.msgs.push({ from: "sys", text: "Hai rifiutato la proposta." }); save(); render(); },
  done: d => {
    const c = state.chats.find(x => x.id === d.id), l = listing(c.listingId);
    c.status = "conclusa"; c.rating = ui.stars; c.updated = Date.now();
    state.impact.kg += kgOf(l); state.impact.scambi += 1;
    if (c.iAmGiver && c.kind === "dono") {
      const g = addGrani(Math.floor(kgOf(l) * GRANI.perKgDono), `Dono di ${productName(l.product).toLowerCase()}`);
      c.graniEarned = g;
      c.msgs.push({ from: "sys", text: g ? `Scambio concluso: +${g} Grani per il tuo dono.` : "Scambio concluso. Hai raggiunto il tetto mensile di Grani." });
    } else c.msgs.push({ from: "sys", text: c.kind === "dono" ? `Scambio concluso: ${c.with} riceve i Grani per il dono.` : "Baratto concluso. Grazie!" });
    l.closed = true; save(); toast("Scambio concluso · " + num(kgOf(l)) + " kg salvati"); render();
  },
  going: d => { const e = state.events.find(x => x.id === d.id); e.going = !e.going; save(); render(); },
  plan: d => { const p = state.plan.find(x => x.product === d.v); p.mine = !p.mine; save(); toast(p.mine ? "Sei nel piano del quartiere" : "Tolto dal piano"); render(); },
  delbed: d => { state.beds = state.beds.filter(b => b.id !== d.id); save(); go("#/garden"); },
  delwish: d => { state.wishes = state.wishes.filter(w => w.id !== d.id); save(); render(); },
  book: d => {
    const t = TOOLS.find(x => x.id === d.id);
    if (state.grani.saldo < t.cost) return;
    state.grani.saldo -= t.cost;
    state.grani.mov.unshift({ n: -t.cost, why: "Prenotazione: " + t.name, at: Date.now() });
    const code = Math.random().toString(36).slice(2, 8).toUpperCase();
    state.bookings.unshift({ tool: t.name, keeper: t.keeper, days: ui.days, code, at: Date.now() });
    save(); toast("Prenotato! Codice " + code); go("#/tools");
  },
  logout: () => { state.user = null; save(); go("#/welcome"); },
  reset: () => { if (confirm("Cancellare tutti i dati di ORTY da questo browser?")) { reset(); applyTheme(); go("#/welcome"); render(); } },
};

function keepPub() {
  const f = document.querySelector('[data-form="publish"]');
  if (f) ui.pub = Object.fromEntries(new FormData(f).entries());
}
function afterLocation() {
  const near = activeListings().filter(wishMatch);
  near.forEach(l => notify(`Match: ${productName(l.product).toLowerCase()} a ${fmtDist(distance(me(), l))} da ${l.owner}`, "#/listing/" + l.id));
  toast("Posizione salvata");
  go("#/map");
}

// ---------- moduli ----------
const FORM = {
  async login(f) {
    const acc = state.account;
    if (!acc || (acc.email !== f.id.trim().toLowerCase() && acc.phone !== f.id.trim())) return toast("Nessun account con questi dati: creane uno.");
    if (acc.pw !== await hash(f.pw)) return toast("Password non corretta.");
    state.user = { ...acc.profile }; save(); go("#/map");
  },
  forgot() { toast("Se l’account esiste, ti abbiamo mandato un link."); go("#/login"); },
  async signup(f) {
    ui.draft = { name: f.name.trim(), email: f.email.trim().toLowerCase(), phone: f.phone.trim(), pw: await hash(f.pw), code: String(Math.floor(100000 + Math.random() * 900000)) };
    go("#/verify");
  },
  verify(f) {
    if (f.code.trim() !== ui.draft.code) return toast("Codice non valido.");
    const profile = { name: ui.draft.name, email: ui.draft.email, phone: ui.draft.phone, lat: null, lng: null };
    state.account = { email: ui.draft.email, phone: ui.draft.phone, pw: ui.draft.pw, profile };
    state.user = { ...profile }; save(); go("#/location");
  },
  propose(f, form) {
    const l = listing(form.dataset.id);
    let offer = "";
    if (l.type === "baratto") {
      const [k, v] = f.offer.split(":");
      offer = k === "L" ? (() => { const m = listing(v); return `${productName(m.product)}, ${qtyLabel(m)}`; })() : `${productName(v)}, ${num(+f.oqty || 1)} ${productUnit(v)}`;
    }
    const first = f.msg.trim() || (l.type === "dono" ? `Ciao! Posso passare a prendere ${productName(l.product).toLowerCase()}?` : `Ciao! Ti propongo ${offer} in cambio.`);
    const c = newChat(l, l.type, { offer, slot: ui.slot, msgs: [{ from: "me", text: first }, { from: "sys", text: `Proposta inviata · ritiro: ${ui.slot}` }] });
    later(1800, () => {
      c.status = "accettata"; c.unread = true; c.updated = Date.now();
      c.msgs.push({ from: "them", text: `Ciao! Va benissimo, ${ui.slot.toLowerCase()} al cancello. A presto!` });
      notify(`${l.owner} ha accettato la tua proposta`, "#/chat/" + c.id);
    });
    toast("Proposta inviata"); go("#/chat/" + c.id);
  },
  msg(f, form) {
    const t = f.t.trim(); if (!t) return;
    const c = state.chats.find(x => x.id === form.dataset.id);
    c.msgs.push({ from: "me", text: t }); c.updated = Date.now(); save(); render();
    if (c.status !== "conclusa" && c.status !== "rifiutata") later(1500, () => { c.msgs.push({ from: "them", text: ["Perfetto 👍", "D’accordo, a presto!", "Grazie mille!"][c.msgs.length % 3] }); });
  },
  publish(f) {
    const pos = me();
    const p = offset(pos.lat, pos.lng, 8, 6);
    const l = { id: uid(), mine: true, owner: state.user.name, ...p, product: ui.pubProduct, qty: Math.max(0.5, +f.qty || 1), type: ui.pubType, wants: ui.pubType === "baratto" ? ui.pubWants : [], note: f.note.trim(), photo: ui.photo, created: Date.now(), until: new Date(f.until + "T20:00").getTime() };
    state.listings.push(l); save();
    ui.photo = null; ui.pubWants = []; ui.pub = null;
    toast("Annuncio pubblicato sulla mappa");
    // Simulazione: un vicino risponde dopo qualche secondo
    const who = NEIGHBOURS[Math.floor(Math.random() * NEIGHBOURS.length)];
    later(4000, () => {
      const offer = l.type === "baratto" ? (l.wants[0] ? `${productName(l.wants[0])}, 1 ${productUnit(l.wants[0])}` : "Fagiolini, 1 kg") : "";
      const c = newChat(l, l.type, { with: who, incoming: true, offer, slot: "Domani 10:00", msgs: [{ from: "them", text: l.type === "dono" ? `Ciao! Mi piacerebbero ${productName(l.product).toLowerCase()}, posso passare domani alle 10?` : `Ciao! Ti propongo ${offer} per ${productName(l.product).toLowerCase()}. Domani alle 10?` }] });
      c.unread = true;
      notify(`${who} è interessato al tuo annuncio di ${productName(l.product).toLowerCase()}`, "#/chat/" + c.id);
    });
    go("#/mine");
  },
  post(f) {
    state.posts.unshift({ id: uid(), cat: f.cat, title: f.title.trim(), body: f.body.trim(), author: state.user.name, icon: f.icon, replies: [] });
    save(); ui.ctab = "bacheca"; toast("Post pubblicato"); go("#/community/bacheca");
  },
  reply(f, form) {
    const t = f.t.trim(); if (!t) return;
    state.posts.find(p => p.id === form.dataset.id).replies.push({ author: state.user.name, text: t }); save(); render();
  },
  bed(f) { state.beds.push({ id: uid(), name: f.name.trim(), obstacle: f.obstacle }); save(); render(); },
  measure(f) {
    const b = state.beds.find(x => x.id === f.bed) || { name: "Orto" };
    state.measures.unshift({ ph: +f.ph, hum: +f.hum || 0, npk: f.npk, tool: f.tool, bedName: b.name, at: Date.now() });
    const g = addGrani(GRANI.misura, "Misura del suolo condivisa");
    save(); toast(g ? `Misura salvata · +${g} Grani` : "Misura salvata · tetto mensile di Grani raggiunto"); render();
  },
  wish(f) { state.wishes.push({ id: uid(), product: f.product, km: +f.km }); save(); render(); },
  name(f) { state.user.name = f.name.trim(); if (state.account) state.account.profile.name = state.user.name; save(); toast("Salvato"); },
};

document.addEventListener("click", e => {
  const a = e.target.closest("[data-act]");
  if (!a) return;
  e.preventDefault();
  ACT[a.dataset.act] && ACT[a.dataset.act](a.dataset, a);
});
document.addEventListener("submit", e => {
  const form = e.target.closest("[data-form]");
  if (!form) return;
  e.preventDefault();
  const f = Object.fromEntries(new FormData(form).entries());
  FORM[form.dataset.form] && FORM[form.dataset.form](f, form);
});
document.addEventListener("input", e => {
  const el = e.target;
  if (el.dataset.input === "q") {
    ui.q = el.value;
    clearTimeout(ui.qt); ui.qt = setTimeout(() => { render(); const i = document.querySelector('[data-input="q"]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 350);
  }
});
document.addEventListener("change", e => {
  const el = e.target;
  if (el.dataset.input === "dark") { state.settings.dark = el.checked; save(); applyTheme(); }
  if (el.dataset.input === "obstacle") { state.beds.find(b => b.id === el.dataset.id).obstacle = el.value; save(); render(); }
  if (el.dataset.input === "photo" && el.files[0]) {
    const img = new Image(), url = URL.createObjectURL(el.files[0]);
    img.onload = () => { // riduce la foto per non riempire la memoria del browser
      const k = Math.min(1, 900 / Math.max(img.width, img.height));
      const cv = document.createElement("canvas"); cv.width = img.width * k; cv.height = img.height * k;
      cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
      ui.photo = cv.toDataURL("image/jpeg", 0.78); URL.revokeObjectURL(url); render();
    };
    img.src = url;
  }
});
