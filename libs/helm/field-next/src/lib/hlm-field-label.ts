import { Directive } from '@angular/core';
import { BrnFieldLabel } from '@spartan-ng/brain/field-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmFieldLabel],hlm-field-label',
	exportAs: 'hlmFieldLabel',
	hostDirectives: [{ directive: BrnFieldLabel, inputs: ['id', 'for', 'nativeLabel'] }],
	host: { 'data-slot': 'field-label' },
})
export class HlmFieldLabel {
	constructor() {
		classes(
			() =>
				'spartan-label flex items-center select-none group-data-disabled:pointer-events-none group-data-disabled:opacity-50 peer-disabled:cursor-not-allowed',
		);
		classes(() => [
			'spartan-field-label group/field-label peer/field-label flex w-fit group-data-disabled/field:opacity-50',
			'has-[>[data-slot=field]]:w-full has-[>[data-slot=field]]:flex-col',
		]);
	}
}
