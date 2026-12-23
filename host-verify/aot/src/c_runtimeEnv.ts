import { Directive } from '@angular/core';
import { cn } from 'cn';
import { fixedDts, MARK_DTS } from 'pkg';
import { arrow, fixed, list, listConcat, tpl, twoLines, typed } from './fns';
const C = 'm-1'; const FLAG = true; const v = () => cn('p-4');
export const keep = [cn, fixedDts, MARK_DTS, arrow, fixed, list, listConcat, tpl, twoLines, typed, C, FLAG, v];
@Directive({ selector: '[x]', host: { class: fixed((globalThis as any).x) } })
export class D {}
