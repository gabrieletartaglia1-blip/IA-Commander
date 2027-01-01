import { describe, expect, it } from 'vitest';
import { isNewer, netUrl, pieces } from '../src/android-lib.ts';

describe('app Android', () => {
  it('confronta le versioni per numero, non per testo', () => {
    expect(isNewer('1.10.0', '1.9.9')).toBe(true);
    expect(isNewer('1.3.7', '1.3.7')).toBe(false);
    expect(isNewer('1.3.6', '1.3.7')).toBe(false);
    expect(isNewer('2.0', '1.9.9')).toBe(true);
  });
  it('mette metodo, corpo e intestazioni nell\'indirizzo per il telefono', () => {
    const u = new URL(netUrl('https://app', 'https://a.it/x?y=1&z=2', { method: 'POST', body: '{"a":"è&b"}', headers: { Accept: 'application/json', 'Content-Type': 'application/json' } }));
    expect(u.pathname).toBe('/__net');
    expect(Object.fromEntries(u.searchParams)).toEqual({ u: 'https://a.it/x?y=1&z=2', m: 'POST', b: '{"a":"è&b"}', a: 'application/json', c: 'application/json' });
  });
  it('taglia il testo a pezzi senza spezzare le emoji', () => {
    const text = 'ab😀cd😀';
    const out = [...pieces(text, 3)];
    expect(out.join('')).toBe(text);
    expect(out.every((p) => p.length <= 3 && !/[\ud800-\udbff]$/.test(p))).toBe(true);
  });
});
