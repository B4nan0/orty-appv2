// Dati di partenza e regole di ORTY (versione dimostrativa, senza server)

export const PRODUCTS = [
  { id: "pomodoro", name: "Pomodori", unit: "kg" },
  { id: "zucchina", name: "Zucchine", unit: "kg" },
  { id: "insalata", name: "Insalata", unit: "cespi" },
  { id: "basilico", name: "Basilico", unit: "mazzi" },
  { id: "carota", name: "Carote", unit: "kg" },
  { id: "fagiolini", name: "Fagiolini", unit: "kg" },
  { id: "fragola", name: "Fragole", unit: "kg" },
  { id: "peperone", name: "Peperoni", unit: "kg" },
  { id: "semi", name: "Semi", unit: "bustine" },
];
export const productName = id => (PRODUCTS.find(p => p.id === id) || { name: id }).name;
export const productUnit = id => (PRODUCTS.find(p => p.id === id) || { unit: "pz" }).unit;

// Regole dei Grani (dal documento di progetto)
export const GRANI = {
  perKgDono: 1,        // 1 Grano per ogni kg donato e confermato da chi riceve
  misura: 2,           // misura del suolo condivisa
  prestito: 3,         // prestito del proprio strumento alla cassetta
  maxMese: 30,         // tetto mensile
  scadenzaMesi: 12,    // i Grani scadono dopo 12 mesi
};

export const NEIGHBOURS = ["Laura G.", "Marco R.", "Giulia P.", "Andrea D.", "Sara M.", "Paolo F.", "Elena T.", "Luca B."];

// Annunci di esempio, posizionati attorno all’utente (offset in metri)
export const SEED_LISTINGS = [
  { product: "pomodoro", qty: 2, type: "dono", owner: "Marco R.", dx: 120, dy: 90, wants: [], note: "Cuore di bue, raccolti stamattina. Ritiro al cancello." },
  { product: "zucchina", qty: 3, type: "baratto", owner: "Laura G.", dx: -160, dy: 140, wants: ["basilico", "peperone"], note: "Zucchine romanesche senza trattamenti." },
  { product: "basilico", qty: 4, type: "dono", owner: "Giulia P.", dx: 240, dy: -60, wants: [], note: "Basilico genovese in vaso, tagliato al momento." },
  { product: "fragola", qty: 1, type: "baratto", owner: "Sara M.", dx: -90, dy: -210, wants: ["insalata"], note: "Fragole di bosco, poche ma profumatissime." },
  { product: "insalata", qty: 6, type: "dono", owner: "Paolo F.", dx: 330, dy: 210, wants: [], note: "Lattuga e gentilina, troppe tutte insieme!" },
  { product: "peperone", qty: 2, type: "baratto", owner: "Elena T.", dx: -300, dy: -40, wants: ["pomodoro", "carota"], note: "Peperoni gialli e rossi." },
  { product: "carota", qty: 1.5, type: "dono", owner: "Luca B.", dx: 60, dy: -330, wants: [], note: "Carote piccole ma dolci." },
  { product: "fagiolini", qty: 1, type: "baratto", owner: "Andrea D.", dx: 410, dy: -170, wants: ["zucchina"], note: "Fagiolini verdi, ultimi della stagione." },
];

export const TOOLS = [
  { id: "phmetro", name: "pHmetro digitale", use: "Acidità del terreno", cost: 4, keeper: "Andrea D." },
  { id: "npk", name: "Kit azoto, fosforo, potassio", use: "Concimare solo quanto serve", cost: 6, keeper: "Orto di via Roma" },
  { id: "conducimetro", name: "Conducimetro", use: "Salinità e conducibilità", cost: 5, keeper: "Biblioteca di quartiere", busy: true },
  { id: "umidita", name: "Sensore di umidità connesso", use: "Irrigare solo quando serve", cost: 3, keeper: "Andrea D." },
  { id: "compost", name: "Termometro da compost", use: "Maturazione del compost", cost: 2, keeper: "Orto di via Roma" },
  { id: "luxmetro", name: "Luxmetro", use: "Verificare sole e ombra sul campo", cost: 2, keeper: "Giulia P." },
];

// Ore di sole diretto e colture adatte (indicazioni generali)
export const SUN_CLASSES = [
  { min: 6, name: "Pieno sole", color: "#E9A83B", crops: ["pomodoro", "peperone", "zucchina", "fagiolini", "basilico", "fragola"], extra: "Pomodori, peperoni, melanzane, zucchine, fagioli, basilico" },
  { min: 4, name: "Mezz’ombra", color: "#A9CF6E", crops: ["insalata", "carota", "fagiolini"], extra: "Insalate, bietole, cavoli, piselli, carote, prezzemolo" },
  { min: 2, name: "Ombra luminosa", color: "#7FA6C9", crops: ["insalata"], extra: "Lattuga, spinaci, rucola, menta, erba cipollina" },
  { min: 0, name: "Ombra", color: "#8A6A4F", crops: [], extra: "Compostiera, semenzaio estivo, rimessa attrezzi" },
];
export const sunClass = h => SUN_CLASSES.find(c => h >= c.min);

export const OBSTACLES = [
  { id: "nessuno", name: "Nessun ostacolo", loss: 0 },
  { id: "poco", name: "Pochi ostacoli (siepe bassa)", loss: 0.2 },
  { id: "medio", name: "Alberi o muri vicini", loss: 0.4 },
  { id: "molto", name: "Palazzi alti intorno", loss: 0.65 },
];

export const SEED_POSTS = [
  { id: "p1", cat: "Domanda", title: "Peronospora sui pomodori?", body: "Le foglie basse hanno macchie marroni. Qualcuno ha esperienza?", author: "Linda B.", icon: "pomodoro", replies: [{ author: "Andrea D.", text: "Prova il rame, verso sera, e togli le foglie basse." }, { author: "Laura G.", text: "Non bagnare le foglie quando annaffi." }] },
  { id: "p2", cat: "Avviso", title: "Semi di fagiolo in regalo", body: "Ho una ventina di bustine di semi di fagiolo borlotto. Passate in via Verdi!", author: "Paolo F.", icon: "semi", replies: [] },
  { id: "p3", cat: "Consiglio", title: "Pacciamatura per le fragole", body: "Con la paglia sotto le piante le fragole restano pulite e il terreno umido più a lungo.", author: "Sara M.", icon: "fragola", replies: [] },
];

export const SEED_EVENTS = [
  { id: "e1", day: "Sab", date: "9 gen", title: "Scambio di semi", place: "Orto condiviso di via Roma", time: "10:00–12:00", people: 23 },
  { id: "e2", day: "Dom", date: "17 gen", title: "Laboratorio compost", place: "Parco nord", time: "10:30–12:30", people: 14 },
  { id: "e3", day: "Sab", date: "23 gen", title: "Misure del suolo insieme", place: "Biblioteca di quartiere", time: "15:00–17:00", people: 9 },
];

export const SEED_PLAN = [
  { product: "pomodoro", have: 12, need: 10 },
  { product: "fagiolini", have: 2, need: 4 },
  { product: "carota", have: 0, need: 3 },
  { product: "insalata", have: 5, need: 6 },
  { product: "peperone", have: 2, need: 5 },
];

export const DEFAULT_POS = { lat: 45.4642, lng: 9.19 }; // usata solo se la posizione non è disponibile
