import { Directive } from '@angular/core';
import { BrnFieldItem } from '@spartan-ng/brain/field-next';

@Directive({
	selector: '[spartanMessageBox]',
	hostDirectives: [BrnFieldItem],
	host: { class: 'spartan-message-box' },
})
export class MessageBox {}
