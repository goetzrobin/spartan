import { Directive } from '@angular/core';
import { BrnLabel } from '@spartan-ng/brain/label';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmLabel]',
	exportAs: 'hlmLabel',
	hostDirectives: [{ directive: BrnLabel, inputs: ['id', 'for'] }],
	host: { 'data-slot': 'label' },
})
export class HlmLabel {
	constructor() {
		classes(
			'spartan-label flex items-center select-none group-data-[disabled=true]:pointer-events-none peer-disabled:cursor-not-allowed',
		);
	}
}
