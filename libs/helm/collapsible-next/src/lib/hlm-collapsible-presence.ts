import { Directive } from '@angular/core';
import { BrnCollapsiblePresence } from '@spartan-ng/brain/collapsible-next';

@Directive({
	selector: 'ng-template[hlmCollapsiblePresence]',
	exportAs: 'hlmCollapsiblePresence',
	hostDirectives: [
		{
			directive: BrnCollapsiblePresence,
			inputs: ['brnCollapsiblePresenceKeepMounted: hlmCollapsiblePresenceKeepMounted'],
		},
	],
})
export class HlmCollapsiblePresence {}
