/** Le funzioni di registro per i moduli `w29-spells*.ts`: le regole che registrano appartengono a quest'area (vedi registry.ts). */
import * as reg from './registry.ts';

export * from './registry.ts';
export const defineCond = <R extends object>(rule: reg.CondRule<R>): void => reg.inArea29('spells', reg.defineCond<R>)(rule);
export const defineCount = <R extends object>(rule: reg.CountRule<R>): void => reg.inArea29('spells', reg.defineCount<R>)(rule);
export const defineCost = <R extends object>(rule: reg.CostRule<R>): void => reg.inArea29('spells', reg.defineCost<R>)(rule);
export const defineHead = reg.inArea29('spells', reg.defineHead);
export const defineLine = reg.inArea29('spells', reg.defineLine);
export const defineRewrite = reg.inArea29('spells', reg.defineRewrite);
export const defineSentence29 = reg.inArea29('spells', reg.defineSentence29);
export const defineWhole = reg.inArea29('spells', reg.defineWhole);
export const defineCard = reg.inArea29('spells', reg.defineCard);
export const defineFirst29 = reg.inArea29('spells', reg.defineFirst29);
export const definePre29 = reg.inArea29('spells', reg.definePre29);
export const defineFirstLine = reg.inArea29('spells', reg.defineFirstLine);
