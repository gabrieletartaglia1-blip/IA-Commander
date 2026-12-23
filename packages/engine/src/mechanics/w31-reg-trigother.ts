/** Le funzioni di registro per i moduli `w31-trigother*.ts` (quinta lettura, vedi registry.ts): i nomi sono quelli di sempre. */
import * as reg from './registry.ts';

export * from './registry.ts';
export const defineCond = <R extends object>(rule: reg.CondRule<R>): void => reg.inGroup31('trigother', reg.defineCond<R>)(rule);
export const defineCount = <R extends object>(rule: reg.CountRule<R>): void => reg.inGroup31('trigother', reg.defineCount<R>)(rule);
export const defineCost = <R extends object>(rule: reg.CostRule<R>): void => reg.inGroup31('trigother', reg.defineCost<R>)(rule);
export const defineFilter = <R extends object>(rule: reg.FilterRule<R>): void => reg.inGroup31('trigother', reg.defineFilter<R>)(rule);
export const defineHead = reg.inGroup31('trigother', reg.defineHead);
export const defineLine = reg.inGroup31('trigother', reg.defineLine);
export const defineRewrite = reg.inGroup31('trigother', reg.defineRewrite);
export const defineSentence29 = reg.inGroup31('trigother', reg.defineSentence29);
export const defineWhole = reg.inGroup31('trigother', reg.defineWhole);
export const defineCard = reg.inGroup31('trigother', reg.defineCard);
export const defineFirst29 = reg.inGroup31('trigother', reg.defineFirst29);
export const definePre29 = reg.inGroup31('trigother', reg.definePre29);
export const defineFirstLine = reg.inGroup31('trigother', reg.defineFirstLine);
