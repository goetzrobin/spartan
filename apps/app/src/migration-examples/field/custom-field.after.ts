import { Directive } from '@angular/core';
import { BrnField } from '@spartan-ng/brain/field-next';

@Directive({
	selector: '[spartanFieldBox]',
	hostDirectives: [{ directive: BrnField, inputs: ['name', 'disabled', 'invalid', 'validationMode'] }],
	host: { class: 'spartan-field-box' },
})
export class FieldBox {}
