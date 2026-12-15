import { Directive } from '@angular/core';
import { BrnFieldA11yService } from '@spartan-ng/brain/field';

@Directive({
	selector: '[spartanMessageBox]',
	providers: [BrnFieldA11yService],
	host: { class: 'spartan-message-box' },
})
export class MessageBox {}
