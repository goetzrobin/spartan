import { Directive } from '@angular/core';
import { BrnTabsPresence } from '@spartan-ng/brain/tabs-next';

@Directive({
	selector: 'ng-template[hlmTabsPresence]',
	exportAs: 'hlmTabsPresence',
	hostDirectives: [
		{
			directive: BrnTabsPresence,
			inputs: ['brnTabsPresence: hlmTabsPresence', 'brnTabsPresenceKeepMounted: hlmTabsPresenceKeepMounted'],
		},
	],
})
export class HlmTabsPresence {}
