/**
 * La memoria che alcuni moduli del motore tengono fuori dallo stato della partita (di solito una scelta in sospeso):
 * chi la registra qui la ritrova quando si riprende una partita salvata.
 */
const MODULES = new Map<string, { get: () => unknown; set: (v: unknown) => void }>();

/** `get` restituisce una copia da salvare; `set` la rimette (undefined: riparte vuota). */
export function registerMemory(name: string, get: () => unknown, set: (v: unknown) => void): void {
  MODULES.set(name, { get, set });
}
export function readModules(): Record<string, unknown> {
  return Object.fromEntries([...MODULES].map(([k, m]) => [k, m.get()]));
}
export function writeModules(v: Record<string, unknown>): void {
  for (const [k, m] of MODULES) m.set(v[k]);
}

/** Svuota la mappa e ci rimette i valori salvati. */
export function refill<K, V>(map: Map<K, V>, saved: unknown): void {
  map.clear();
  if (saved instanceof Map) for (const [k, v] of saved as Map<K, V>) map.set(k, v);
}
