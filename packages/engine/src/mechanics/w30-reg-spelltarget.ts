/** Le funzioni di registro per i moduli `w30-spelltarget*.ts` (quarta lettura, vedi registry.ts): i nomi sono quelli di sempre. */
import * as reg from './registry.ts';

export * from './registry.ts';
export const defineCond = <R extends object>(rule: reg.CondRule<R>): void => reg.inGroup30('spelltarget', reg.defineCond<R>)(rule);
export const defineCount = <R extends object>(rule: reg.CountRule<R>): void => reg.inGroup30('spelltarget', reg.defineCount<R>)(rule);
export const defineCost = <R extends object>(rule: reg.CostRule<R>): void => reg.inGroup30('spelltarget', reg.defineCost<R>)(rule);
export const defineFilter = <R extends object>(rule: reg.FilterRule<R>): void => reg.inGroup30('spelltarget', reg.defineFilter<R>)(rule);
export const defineHead = reg.inGroup30('spelltarget', reg.defineHead);
export const defineLine = reg.inGroup30('spelltarget', reg.defineLine);
export const defineRewrite = reg.inGroup30('spelltarget', reg.defineRewrite);
export const defineSentence29 = reg.inGroup30('spelltarget', reg.defineSentence29);
export const defineWhole = reg.inGroup30('spelltarget', reg.defineWhole);
export const defineCard = reg.inGroup30('spelltarget', reg.defineCard);
export const defineFirst29 = reg.inGroup30('spelltarget', reg.defineFirst29);
export const definePre29 = reg.inGroup30('spelltarget', reg.definePre29);
export const defineFirstLine = reg.inGroup30('spelltarget', reg.defineFirstLine);
