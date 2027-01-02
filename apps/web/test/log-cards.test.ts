import { describe, expect, it } from 'vitest';
import type { Card } from '@iac/cards';
import type { CardObject, GameState } from '@iac/engine';
import { LogCards } from '../src/log-cards.ts';

const obj = (name: string, extra: Partial<Card> = {}, id = 1): CardObject => ({ id, owner: 0, isCommander: false, card: { name, typeLine: '', oracleText: '', manaCost: '', ...extra } as Card });
const found = (c: LogCards, text: string) => c.split(text).filter((p) => p.card).map((p) => p.text);

describe('carte nel registro', () => {
  it('trova i nomi, anche con la virgola, e lascia intero il testo', () => {
    const c = new LogCards();
    for (const n of ['Krenko', 'Krenko, Mob Boss', 'Sol Ring', 'Opt', "Jace's Ingenuity"]) c.add(obj(n));
    const text = "Aurora lancia Krenko, Mob Boss, Sol Ring e Jace's Ingenuity. Optare no.";
    expect(found(c, text)).toEqual(['Krenko, Mob Boss', 'Sol Ring', "Jace's Ingenuity"]);
    expect(c.split(text).map((p) => p.text).join('')).toBe(text);
    expect(found(new LogCards(), text)).toEqual([]);
  });
  it('mostra il retro delle carte a due facce e la carta intera per le divise', () => {
    const c = new LogCards();
    c.add({ ...obj('Arlinn // Moon', { image: 'f', faces: [{ name: 'Arlinn', image: 'f' }, { name: 'Moon', image: 'b', oracleText: 'retro' }] as Card['faces'] }), image: 'https://x/front/1.jpg' });
    c.add(obj('Fire // Ice', { faces: [{ name: 'Fire' }, { name: 'Ice' }] as Card['faces'] }));
    const [moon] = c.split('Moon');
    expect([moon.card!.card.name, moon.card!.card.oracleText, moon.card!.image]).toEqual(['Moon', 'retro', 'https://x/back/1.jpg']);
    expect(c.split('Ice')[0].card!.card.name).toBe('Fire // Ice');
  });
  it('ricorda le pedine sparite, com\'erano, senza i segnalini di adesso', () => {
    const c = new LogCards();
    const token = obj('Tesoro', {}, 7);
    c.addTable({ battlefield: [{ obj: token }], stack: [] } as unknown as GameState);
    token.card = obj('Altro').card;
    const [, t] = c.split('Brando sacrifica Tesoro.');
    expect([t.card!.card.name, t.card!.id]).toEqual(['Tesoro', -1]);
  });
});
