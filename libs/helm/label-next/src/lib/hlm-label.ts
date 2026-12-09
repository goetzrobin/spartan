import { Directive } from '@angular/core';
import { BrnFieldLabel } from '@spartan-ng/brain/field-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmLabel]',
	exportAs: 'hlmLabel',
	hostDirectives: [{ directive: BrnFieldLabel, inputs: ['id', 'for', 'nativeLabel'] }],
	host: { 'data-slot': 'label' },
})
export class HlmLabel {
	constructor() {
		classes(
			() =>
				'spartan-label flex items-center select-none group-data-disabled:pointer-events-none group-data-disabled:opacity-50 peer-disabled:cursor-not-allowed',
		);
	}
}
