# IA Commander

App web per giocare a Magic: The Gathering in formato Commander: una persona contro tre avversari controllati dall'IA.

> Progetto non ufficiale e gratuito, non affiliato a Wizards of the Coast. Dati delle carte da [Scryfall](https://scryfall.com).

## Stato

**Fase 1 (in corso): carte e deck builder**
- Database delle carte generato dai dati bulk di Scryfall. Una carta è valida solo se ha almeno una stampa cartacea **già uscita** (data di uscita ≤ oggi) ed è legale o bandita in Commander. Le carte che compaiono solo in set futuri vengono escluse.
- Deck builder: crea, modifica, salva (nel browser), importa ed esporta liste testuali.
- Controllo di legalità: comandante valido, coppie di comandanti (Partner, Partner with, Friends forever, Background, Doctor's companion), 100 carte, singleton, identità di colore, carte bandite.

**Prossime fasi:** motore di regole (turni, mana, pila, combattimento, danno da comandante), prima IA, partita 1 contro 3, poi copertura carte a ondate.

## Uso

```bash
npm install
npm run sync-cards   # scarica i dati Scryfall (~500 MB, una volta) e genera apps/web/public/cards.json
npm run dev          # apre l'app su http://localhost:5173
```

Senza `sync-cards` l'app usa un piccolo pool di esempio (`cards.sample.json`).

Opzioni di `sync-cards`: `--as-of AAAA-MM-GG` per usare un'altra data di riferimento, `--input file.json` per usare un file bulk già scaricato, `--out percorso`.

## Struttura

```
packages/cards   tipi delle carte, generazione del database, regole di costruzione
packages/deck    modello del mazzo, import/export testo, validazione Commander
apps/web         app React (Vite); manifest PWA presente, modalità offline in una fase successiva
```

```bash
npm test          # test (vitest)
npm run typecheck
npm run build
```
