import { Directive } from '@angular/core';
import { BrnFieldA11yService } from '@spartan-ng/brain/field';

@Directive({
	selector: '[spartanFieldBox]',
	providers: [BrnFieldA11yService],
	host: { class: 'spartan-field-box' },
})
export class FieldBox {}
