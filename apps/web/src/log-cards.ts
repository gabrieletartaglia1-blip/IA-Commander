import type { Card, CardFace } from '@iac/cards';
import type { CardObject, GameState, PlayerSetup } from '@iac/engine';

/** Un pezzo di una riga del registro; `card` c'è se è il nome di una carta della partita. */
export interface LogPart { text: string; card?: CardObject }

/** La carta girata su una faccia, per mostrarla come è scritta nel registro. */
function faceOf(o: CardObject, f: CardFace, i: number): CardObject {
  // Carte divise, avventure e simili hanno un'immagine sola: si mostra la carta intera.
  if (!f.image || i === 0) return o;
  const card: Card = { ...o.card, name: f.name, typeLine: f.typeLine, oracleText: f.oracleText, manaCost: f.manaCost, image: f.image, faces: undefined };
  return { ...o, card, image: o.image?.includes('/front/') ? o.image.replace('/front/', '/back/') : undefined };
}

/**
 * Le carte che il registro può nominare: tutte quelle viste nella partita, anche se poi spariscono
 * (pedine, carte di chi ha perso). Riconosce i loro nomi dentro il testo delle righe.
 */
export class LogCards {
  /** Nomi interi delle carte. */
  private names = new Map<string, CardObject>();
  /** Nomi delle singole facce: valgono se nessuna carta si chiama così. */
  private faces = new Map<string, CardObject>();
  private pattern?: RegExp;

  add(o: CardObject | undefined, card = o?.card, image = o?.image): void {
    if (!o || !card?.name || this.names.has(card.name)) return;
    // Una copia com'è adesso: l'originale cambia quando si trasforma. Senza il suo id non eredita i segnalini di oggi.
    const seen: CardObject = { ...o, card, image, id: -1 };
    this.names.set(card.name, seen);
    card.faces?.forEach((f, i) => { if (!this.faces.has(f.name)) this.faces.set(f.name, faceOf(seen, f, i)); });
    this.pattern = undefined;
  }

  /** Solo il campo e la pila: è lì che nascono pedine e copie. */
  addTable(s: GameState): void {
    for (const p of s.battlefield) this.add(p.obj);
    for (const i of s.stack) this.add(i.source);
  }

  addGame(s: GameState): void {
    for (const p of s.players) for (const zone of [p.commandZone, p.hand, p.graveyard, p.exile, p.library]) for (const o of zone) this.add(o);
    for (const p of s.battlefield) this.add(p.obj.front && p.obj, p.obj.front, p.obj.frontImage);
    this.addTable(s);
  }

  addSetups(setups: readonly PlayerSetup[]): void {
    setups.forEach((p, owner) => { for (const card of [...p.commanders, ...p.cards]) this.add({ id: -1, card, owner, isCommander: false }); });
  }

  split(text: string): LogPart[] {
    if (!this.pattern) {
      // Prima i nomi lunghi: "Krenko, Mob Boss" e non un'altra carta che si chiama "Krenko".
      const all = [...new Set([...this.names.keys(), ...this.faces.keys()])].sort((a, b) => b.length - a.length);
      this.pattern = new RegExp(`(?<![\\p{L}\\p{N}])(?:${all.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') || '(?!)'})(?![\\p{L}\\p{N}])`, 'gu');
    }
    const out: LogPart[] = [];
    let at = 0;
    for (const m of text.matchAll(this.pattern)) {
      if (m.index > at) out.push({ text: text.slice(at, m.index) });
      out.push({ text: m[0], card: this.names.get(m[0]) ?? this.faces.get(m[0]) });
      at = m.index + m[0].length;
    }
    if (at < text.length) out.push({ text: text.slice(at) });
    return out;
  }
}
