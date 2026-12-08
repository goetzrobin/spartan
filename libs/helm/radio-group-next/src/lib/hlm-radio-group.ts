import { Directive } from '@angular/core';
import { BrnRadioGroup } from '@spartan-ng/brain/radio-group-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmRadioGroup],hlm-radio-group',
	exportAs: 'hlmRadioGroup',
	hostDirectives: [
		{
			directive: BrnRadioGroup,
			inputs: ['orientation', 'compareWith', 'aria-invalid', 'aria-label', 'aria-labelledby', 'aria-describedby'],
		},
	],
	host: {
		'data-slot': 'radio-group',
	},
})
export class HlmRadioGroup {
	constructor() {
		classes(() => 'spartan-radio-group w-full');
	}
}
