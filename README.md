# IA Commander

Gioco per Windows e Android per giocare a Magic: The Gathering in formato Commander: tu contro tre avversari controllati dall'IA.

**[Scarica l'ultima versione](https://github.com/gabrieletartaglia1-blip/IA-Commander/releases/latest)** (Windows: `IA-Commander-Setup-….exe`; Android: `IA-Commander-….apk`)

> Progetto non ufficiale e gratuito, non affiliato a Wizards of the Coast. Dati e immagini delle carte da [Scryfall](https://scryfall.com).

## Installazione

### Windows

1. Scarica l'installer dal link qui sopra e avvialo. Non è firmato, quindi Windows può mostrare un avviso: **Ulteriori informazioni → Esegui comunque**.
2. Al primo avvio l'app scarica le carte da Scryfall e le salva sul computer. Serve la connessione e ci vuole un po'.
3. Crea o importa un mazzo, poi premi **Gioca una partita**.

L'app si aggiorna da sola: quando esce una versione nuova la scarica e propone **Riavvia e aggiorna**.

### Android (8 o successivo)

1. Dal telefono scarica il file `.apk` dal link qui sopra e aprilo. Android chiede di permettere l'installazione da quell'origine: è normale per le app fuori dal Play Store.
2. Al primo avvio l'app scarica le carte (circa 60 MB): meglio con il Wi-Fi, tenendola aperta.

Un tocco gioca la carta; **tenendola premuta** la vedi grande, con il testo. Al tavolo lo schermo va in orizzontale.

Anche qui l'app si aggiorna da sola: quando esce una versione nuova la scarica e propone **Aggiorna**. La prima volta Android chiede di permettere all'app di installare aggiornamenti; alla fine l'app si chiude e la riapri tu. Mazzi, partite e statistiche restano su ogni dispositivo: per portare un mazzo sul telefono copia la lista o importalo da Archidekt.

## Che cosa fa

### Partita

- Quattro giocatori: tu e tre IA. Per te e per ogni avversario scegli un mazzo salvato oppure uno casuale, costruito attorno al suo comandante (circa tre su dieci hanno quattro o cinque colori, anche con coppie di comandanti con Partner).
- Le regole di Commander: zona di comando, danno da comandante, mulligan, pila con risposte, combattimento fra più giocatori.
- Le scelte delle tue carte le fai tu: bersagli, modi, costi, ordine.
- Le IA provano le mosse su una copia della partita prima di farle, senza guardare le carte nascoste.
- Il tavolo mostra la pila, le frecce verso i bersagli e il registro di quello che è successo.
- Scegli la difficoltà delle IA e quanto vanno veloci. La barra spaziatrice preme il tasto per proseguire.
- Quando attacchi o blocchi vedi prima quanti danni passano e quali creature muoiono, senza contare le risposte.
- Puoi segnare una carta in mano con **Tieni mana**: il pagamento automatico cerca di lasciarti il mana per lanciarla.
- La partita si salva da sola e si riprende anche dopo aver chiuso l'app.
- Alla fine c'è un riepilogo con i punti vita turno per turno e le fonti di danno; **Statistiche** raccoglie i risultati per mazzo.
- Dalle **Statistiche** rivedi le partite finite sul tavolo, mossa per mossa: avanti, indietro, pausa e velocità. Si tengono gli ultimi 100 replay.

### Mazzi

- Crea, modifica e salva i mazzi.
- Scegli l'immagine di ogni carta e di ogni pedina dal menù Immagini.
- Importa una lista di testo o i mazzi pubblici di un profilo [Archidekt](https://archidekt.com), e copia la lista per usarla altrove.
- **Analisi**: curva di mana, colori, ruoli delle carte, mano di prova e bracket stimato.
- **Prova contro l'IA** gioca tante partite automatiche con il tuo mazzo; **Prova da solo** te lo fa giocare senza avversari attivi.
- **Consigli** (beta): quando ha studiato abbastanza partite con un mazzo, propone quali carte sostituire e con che cosa.
- Controllo di legalità: comandante, coppie di comandanti (Partner, Background, Doctor's companion…), 100 carte, copie singole, identità di colore, carte bandite.

### Carte

- Il motore gestisce per intero **32.686 delle 32.734** carte del formato (dicembre 2026). Le 48 che mancano sono i fogli di adesivi, lasciati fuori di proposito.
- Valgono solo le carte già uscite. L'elenco si aggiorna quando esce un set o con **Aggiorna carte**; anche la lista delle carte bandite si aggiorna da sola.
- "Gestita" vuol dire che il motore ne legge tutto il testo: qualche carta può comunque comportarsi male.

## Segnalare un problema

Premi **🐞 Segnala**, anche a partita in corso, e scrivi che cosa non va. L'app aggiunge la segnalazione, con la situazione della partita, a `Documenti/IA Commander/segnalazioni.txt`. Il file resta sul computer finché non lo mandi tu. Su Android le segnalazioni restano nell'app: per mandarle premi **🐞 Segnala → Condividi le segnalazioni**.

## Sviluppo

Serve [Node.js](https://nodejs.org) 24 (o 22.18 e successive).

```bash
npm install
npm run sync-cards   # scarica i dati di Scryfall (centinaia di MB) e genera apps/web/public/cards.json
npm run dev          # apre l'app nel browser su http://localhost:5173
```

Senza `sync-cards` l'app nel browser usa poche carte di esempio (`cards.sample.json`).

| Comando | Che cosa fa |
| --- | --- |
| `npm run desktop` | avvia l'app desktop in sviluppo |
| `npm run dist:win` | crea l'installer in `apps/desktop/release/` (su Linux serve wine) |
| `npm test` | tutti i test (vitest) |
| `npm run typecheck` | controllo dei tipi |
| `npm run build` | compila l'app web |

Opzioni di `sync-cards`: `--as-of AAAA-MM-GG` per un'altra data di riferimento, `--input file.json` per un file già scaricato, `--out percorso`.

### Struttura

```
packages/cards    tipi delle carte, database da Scryfall, carte bandite, regole di costruzione
packages/deck     modello del mazzo, liste di testo, Archidekt, controllo di legalità
packages/engine   motore di regole, lettura del testo delle carte, IA, mazzi casuali
apps/web          interfaccia React (Vite), usata nel browser, su Windows e su Android
apps/desktop      app Electron per Windows: finestra, salvataggio delle carte, aggiornamenti
apps/android      app Android: la stessa app web in una WebView (vedi il suo README)
```

Il motore ricava le abilità dal testo inglese della carta. Come aggiungere una meccanica è spiegato in [`packages/engine/src/mechanics/README.md`](packages/engine/src/mechanics/README.md).
