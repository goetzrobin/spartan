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
	static ɵfac = i0.ɵɵngDeclareFactory({
		minVersion: '12.0.0',
		version: '21.2.26',
		ngImport: i0,
		type: D,
		deps: [],
		target: i0.ɵɵFactoryTarget.Directive,
	});
	static ɵdir = i0.ɵɵngDeclareDirective({
		minVersion: '14.0.0',
		version: '21.2.26',
		type: D,
		isStandalone: true,
		selector: '[x]',
		host: { classAttribute: 'p-4 m-1  ~hlm' },
		ngImport: i0,
	});
}
i0.ɵɵngDeclareClassMetadata({
	minVersion: '12.0.0',
	version: '21.2.26',
	ngImport: i0,
	type: D,
	decorators: [
		{
			type: Directive,
			args: [{ selector: '[x]', host: { class: listConcat('p-4', 'm-1') } }],
		},
	],
});
