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

## App desktop (Windows)

L'app desktop (Electron) scarica da sola le carte al primo avvio, le salva sul computer e le aggiorna quando esce un nuovo set (o premendo "Aggiorna carte"). I mazzi restano salvati sul computer.

```bash
npm run desktop     # avvia l'app desktop in sviluppo
npm run dist:win    # crea l'installer in apps/desktop/release/ (su Linux serve wine)
```

L'installer per Windows si può anche far costruire a GitHub: scheda **Actions → App desktop → Run workflow**, poi scarica l'artefatto `IA-Commander-Windows`.

### Aggiornamento automatico

L'app controlla all'avvio (e ogni 4 ore) se nelle [Releases](https://github.com/gabrieletartaglia1-blip/IA-Commander/releases) c'è una versione più recente, la scarica in sottofondo e propone "Riavvia e aggiorna" (altrimenti si installa alla chiusura). Serve che il repository sia pubblico.

Per pubblicare una versione nuova:
1. alza `version` in `apps/desktop/package.json` (per esempio da 0.3.0 a 0.3.1);
2. su GitHub: **Actions → App desktop → Run workflow**, spunta **Pubblica** e avvia.

Il workflow crea la Release `v<versione>` con l'installer e il file `latest.yml` che l'app usa per trovare gli aggiornamenti.

## Struttura

```
packages/cards   tipi delle carte, generazione del database, regole di costruzione
packages/deck    modello del mazzo, import/export testo, validazione Commander
apps/web         app React (Vite), usata sia nel browser sia nell'app desktop
apps/desktop     guscio Electron: finestra, salvataggio carte, pacchetto Windows
```

```bash
npm test          # test (vitest)
npm run typecheck
npm run build
```
