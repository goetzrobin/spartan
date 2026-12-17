import { Directive } from '@angular/core';
import { BrnTabsIndicator } from '@spartan-ng/brain/tabs-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmTabsIndicator],hlm-tabs-indicator',
	exportAs: 'hlmTabsIndicator',
	hostDirectives: [{ directive: BrnTabsIndicator, inputs: ['renderBeforeHydration'] }],
	host: {
		'data-slot': 'tabs-indicator',
	},
})
export class HlmTabsIndicator {
	constructor() {
		classes(
			() =>
				'bg-foreground pointer-events-none absolute transition-all duration-200 ease-in-out data-[orientation=horizontal]:bottom-0 data-[orientation=horizontal]:left-0 data-[orientation=horizontal]:h-0.5 data-[orientation=horizontal]:w-(--active-tab-width) data-[orientation=horizontal]:translate-x-(--active-tab-left) data-[orientation=vertical]:top-0 data-[orientation=vertical]:right-0 data-[orientation=vertical]:h-(--active-tab-height) data-[orientation=vertical]:w-0.5 data-[orientation=vertical]:translate-y-(--active-tab-top)',
		);
	}
}
