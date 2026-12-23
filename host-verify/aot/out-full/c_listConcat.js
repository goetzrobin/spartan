import * as i0 from '@angular/core';
import { Directive } from '@angular/core';
import { cn } from 'cn';
import { fixedDts, MARK_DTS } from 'pkg';
import { arrow, fixed, list, listConcat, tpl, twoLines, typed } from './fns';
const C = 'm-1';
const FLAG = true;
const v = () => cn('p-4');
export const keep = [cn, fixedDts, MARK_DTS, arrow, fixed, list, listConcat, tpl, twoLines, typed, C, FLAG, v];
export class D {
	static ɵfac = function D_Factory(__ngFactoryType__) {
		return new (__ngFactoryType__ || D)();
	};
	static ɵdir = /*@__PURE__*/ i0.ɵɵdefineDirective({
		type: D,
		selectors: [['', 'x', '']],
		hostAttrs: [1, 'p-4', 'm-1', '~hlm'],
	});
}
(() => {
	(typeof ngDevMode === 'undefined' || ngDevMode) &&
		i0.ɵsetClassMetadata(
			D,
			[
				{
					type: Directive,
					args: [{ selector: '[x]', host: { class: listConcat('p-4', 'm-1') } }],
				},
			],
			null,
			null,
		);
})();
