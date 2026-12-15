import { Directive } from '@angular/core';
import { BrnFieldDescription } from '@spartan-ng/brain/field-next';

@Directive({
	selector: '[spartanHint]',
	hostDirectives: [{ directive: BrnFieldDescription, inputs: ['id'] }],
	host: { class: 'spartan-hint' },
})
export class Hint {}
