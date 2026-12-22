/** Le funzioni di registro per i moduli `w29-statics*.ts`: le regole che registrano appartengono a quest'area (vedi registry.ts). */
import * as reg from './registry.ts';

export * from './registry.ts';
export const defineCond = <R extends object>(rule: reg.CondRule<R>): void => reg.inArea29('statics', reg.defineCond<R>)(rule);
export const defineCount = <R extends object>(rule: reg.CountRule<R>): void => reg.inArea29('statics', reg.defineCount<R>)(rule);
export const defineCost = <R extends object>(rule: reg.CostRule<R>): void => reg.inArea29('statics', reg.defineCost<R>)(rule);
export const defineHead = reg.inArea29('statics', reg.defineHead);
export const defineLine = reg.inArea29('statics', reg.defineLine);
export const defineRewrite = reg.inArea29('statics', reg.defineRewrite);
export const defineSentence29 = reg.inArea29('statics', reg.defineSentence29);
export const defineWhole = reg.inArea29('statics', reg.defineWhole);
export const defineCard = reg.inArea29('statics', reg.defineCard);
export const defineFirst29 = reg.inArea29('statics', reg.defineFirst29);
export const definePre29 = reg.inArea29('statics', reg.definePre29);
export const defineFirstLine = reg.inArea29('statics', reg.defineFirstLine);
