# IA Commander

Gioco per Windows per giocare a Magic: The Gathering in formato Commander: tu contro tre avversari controllati dall'IA.

**[Scarica l'ultima versione](https://github.com/gabrieletartaglia1-blip/IA-Commander/releases/latest)** (file `IA-Commander-Setup-….exe`)

> Progetto non ufficiale e gratuito, non affiliato a Wizards of the Coast. Dati e immagini delle carte da [Scryfall](https://scryfall.com).

## Installazione

1. Scarica l'installer dal link qui sopra e avvialo. Non è firmato, quindi Windows può mostrare un avviso: **Ulteriori informazioni → Esegui comunque**.
2. Al primo avvio l'app scarica le carte da Scryfall e le salva sul computer. Serve la connessione e ci vuole un po'.
3. Crea o importa un mazzo, poi premi **Gioca una partita**.

L'app si aggiorna da sola: quando esce una versione nuova la scarica e propone **Riavvia e aggiorna**.

## Che cosa fa

### Partita

- Quattro giocatori: tu e tre IA. Per te e per ogni avversario scegli un mazzo salvato oppure uno casuale.
- Le regole di Commander: zona di comando, danno da comandante, mulligan, pila con risposte, combattimento fra più giocatori.
- Le scelte delle tue carte le fai tu: bersagli, modi, costi, ordine.
- Le IA provano le mosse su una copia della partita prima di farle, senza guardare le carte nascoste.
- Il tavolo mostra la pila, le frecce verso i bersagli e il registro di quello che è successo.

### Mazzi

- Crea, modifica e salva i mazzi, e scegli l'illustrazione di ogni carta.
- Importa una lista di testo o i mazzi pubblici di un profilo [Archidekt](https://archidekt.com), e copia la lista per usarla altrove.
- Controllo di legalità: comandante, coppie di comandanti (Partner, Background, Doctor's companion…), 100 carte, copie singole, identità di colore, carte bandite.

### Carte

- Il motore gestisce per intero **32.686 delle 32.734** carte del formato (dicembre 2026). Le 48 che mancano sono i fogli di adesivi, lasciati fuori di proposito.
- Valgono solo le carte già uscite. L'elenco si aggiorna quando esce un set o con **Aggiorna carte**; anche la lista delle carte bandite si aggiorna da sola.
- "Gestita" vuol dire che il motore ne legge tutto il testo: qualche carta può comunque comportarsi male.

## Segnalare un problema

Premi **🐞 Segnala**, anche a partita in corso, e scrivi che cosa non va. L'app aggiunge la segnalazione, con la situazione della partita, a `Documenti/IA Commander/segnalazioni.txt`. Il file resta sul computer finché non lo mandi tu.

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
apps/web          interfaccia React (Vite), usata nel browser e nell'app desktop
apps/desktop      app Electron per Windows: finestra, salvataggio delle carte, aggiornamenti
```

Il motore ricava le abilità dal testo inglese della carta. Come aggiungere una meccanica è spiegato in [`packages/engine/src/mechanics/README.md`](packages/engine/src/mechanics/README.md).

### Controlli automatici

A ogni push su un ramo `claude/**` che tocca il motore o le carte, il workflow **Copertura carte** esegue i test, conta le carte gestite e segnala quelle lette in modo diverso rispetto a `main`.

### Pubblicare una versione

1. Alza `version` in `apps/desktop/package.json` e porta la modifica su `main`.
2. Su GitHub: **Actions → App desktop → Run workflow**, spunta **Pubblica** e avvia.

Il workflow esegue i test, costruisce l'installer e crea la Release `v<versione>`, con il file `latest.yml` che l'app usa per trovare gli aggiornamenti. Senza la spunta l'installer resta solo tra gli artefatti del workflow (`IA-Commander-Windows`).
