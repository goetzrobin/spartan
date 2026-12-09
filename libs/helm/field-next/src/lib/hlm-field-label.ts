import { Directive } from '@angular/core';
import { HlmLabel } from '@spartan-ng/helm/label-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmFieldLabel],hlm-field-label',
	exportAs: 'hlmFieldLabel',
	hostDirectives: [HlmLabel],
	host: { 'data-slot': 'field-label' },
})
export class HlmFieldLabel {
	constructor() {
		classes(() => [
			'spartan-field-label group/field-label peer/field-label flex w-fit group-data-disabled/field:opacity-50',
			'has-[>[data-slot=field]]:w-full has-[>[data-slot=field]]:flex-col',
		]);
	}
}
