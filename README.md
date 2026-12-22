# ORTY – Il vicinato che coltiva

App mobile (PWA) per scambiare le eccedenze dell’orto con i vicini, **solo con dono e baratto**.
Progetto di SYMBIOTIC LAB – Linda Busato, Laura Garcia Navarro, Andrea De Bortoli.

È una **web app installabile**: gira nel browser del telefono, si può aggiungere alla schermata Home
e funziona anche offline (tranne le tessere della mappa). Non serve nessun server: si pubblica gratis
con **GitHub Pages**.

## Cosa fa

- **Accesso**: registrazione con codice di verifica, accesso, recupero password, uscita.
- **Posizione**: posizione precisa del telefono oppure punto scelto toccando la mappa.
- **Mappa**: annunci dei vicini con l’icona dell’ortaggio (verde = dono, giallo = baratto), ricerca,
  filtri, distanza e minuti a piedi.
- **Scambi**: scheda annuncio, «Chiedi il ritiro» (dono) o «Proponi un baratto», chat, conferma
  dello scambio e valutazione a stelle.
- **Pubblica**: foto dalla fotocamera, prodotto, quantità, dono o baratto, cosa cerchi in cambio,
  scadenza e dichiarazione di provenienza.
- **Grani**: +1 Grano per kg donato (quando chi riceve conferma), +2 per una misura del suolo,
  tetto di 30 al mese, scadenza 12 mesi; i baratti non danno Grani.
- **Community**: bacheca con post e risposte, eventi con «Partecipo», piano colturale del quartiere.
- **Il mio orto**: alba, tramonto e altezza del sole nel tuo punto (libreria SunCalc), aiuole con
  ore di sole stimate per mese e colture adatte, mappa dei suoli con le misure di pH,
  cassetta degli attrezzi prenotabile con i Grani.
- **Profilo**: Grani e movimenti, impatto (kg salvati, scambi), annunci, lista dei desideri,
  notifiche, tema scuro, cancellazione dei dati.

## Pubblicarla su GitHub Pages

1. Crea un nuovo repository su GitHub, per esempio `orty-app` (pubblico).
2. Carica **il contenuto** di questa cartella nella radice del repository
   (*Add file → Upload files*, trascina tutti i file e le cartelle, poi *Commit changes*).
   In alternativa, da terminale:
   ```bash
   git init
   git add .
   git commit -m "ORTY app"
   git branch -M main
   git remote add origin https://github.com/TUO-UTENTE/orty-app.git
   git push -u origin main
   ```
3. Nel repository apri **Settings → Pages**. In *Build and deployment* scegli
   *Source: Deploy from a branch*, ramo **main**, cartella **/(root)**, poi *Save*.
4. Dopo un minuto l’app è online su `https://TUO-UTENTE.github.io/orty-app/`.

## Installarla sul telefono

- **Android (Chrome)**: apri l’indirizzo, menu ⋮ → *Installa app* o *Aggiungi a schermata Home*.
- **iPhone (Safari)**: apri l’indirizzo, tasto Condividi → *Aggiungi alla schermata Home*.

La posizione del telefono funziona solo su HTTPS, quindi su GitHub Pages sì, aprendo il file
`index.html` direttamente dal computer no.

## Provarla sul computer

Serve un piccolo server locale (i moduli JavaScript non si aprono con doppio clic):

```bash
python3 -m http.server 8000
```
poi apri `http://localhost:8000`.

## Struttura

```
index.html              pagina dell’app
manifest.webmanifest    nome, colori e icone per l’installazione
sw.js                   service worker per l’uso offline
css/style.css           grafica (palette ORTY, tema chiaro e scuro)
js/app.js               schermate, navigazione e azioni
js/store.js             dati salvati nel browser, Grani, distanze
js/data.js              prodotti, regole, strumenti, dati di esempio
js/ui.js                funzioni di interfaccia
js/veg.js               icone degli ortaggi
vendor/                 Leaflet (mappa) e SunCalc (sole), inclusi nel progetto
icons/                  icone dell’app
```

## Limiti della versione dimostrativa

- **Nessun server**: tutti i dati restano nel browser (localStorage) del singolo telefono.
  Gli annunci dei vicini, le loro risposte in chat e le accettazioni sono **simulati**.
- **Accesso dimostrativo**: il codice di verifica è mostrato sullo schermo e la password è salvata
  solo come impronta nel browser. Non è un sistema di sicurezza reale.
- **Ore di sole**: stima dalla durata del giorno (SunCalc) meno le ore basse e gli ostacoli indicati.
  Le ombre reali di edifici e alberi (ShadeMap) e la scansione con la fotocamera sono i passi successivi.
- **Mappa**: usa le tessere di OpenStreetMap, adatte a un prototipo. Per un uso pubblico con molti
  utenti serve un fornitore di tessere proprio (le regole d’uso di OpenStreetMap lo richiedono).

## Prossimi passi

1. Un backend con utenti, annunci e chat condivisi (per esempio Supabase o Firebase).
2. Notifiche push reali per i match con la lista dei desideri.
3. ShadeMap per le ombre di edifici e alberi; scansione dell’orizzonte con fotocamera e bussola.
4. Moderazione delle segnalazioni e verifica legale prima del lancio (ASL, Grani, GDPR).

## Licenze di terze parti

- [Leaflet](https://leafletjs.com) – BSD 2-Clause (vedi `vendor/leaflet/LICENSE`).
- [SunCalc](https://github.com/mourner/suncalc) di Vladimir Agafonkin – BSD 2-Clause (vedi `vendor/suncalc-LICENSE`).
- Dati della mappa © contributori di OpenStreetMap (ODbL).
