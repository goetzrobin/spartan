import { Directive } from '@angular/core';
import { BrnTabs } from '@spartan-ng/brain/tabs-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmTabs],hlm-tabs',
	exportAs: 'hlmTabs',
	hostDirectives: [
		{
			directive: BrnTabs,
			inputs: ['brnTabs: tab', 'defaultValue', 'orientation', 'activationMode'],
			outputs: ['brnTabsChange: tabChange', 'valueChangeDetails', 'tabActivated'],
		},
	],
	host: {
		'data-slot': 'tabs',
	},
})
export class HlmTabs {
	constructor() {
		classes(() => 'group/tabs flex gap-2 data-[orientation=horizontal]:flex-col');
	}
}
