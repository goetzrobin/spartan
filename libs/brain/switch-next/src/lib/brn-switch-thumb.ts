import { Directive } from '@angular/core';
import { BrnSwitchPart } from './brn-switch-part';

@Directive({
	selector: '[brnSwitchThumb],brn-switch-thumb',
	exportAs: 'brnSwitchThumb',
	hostDirectives: [BrnSwitchPart],
	host: {
		role: 'presentation',
	},
})
export class BrnSwitchThumb {}
