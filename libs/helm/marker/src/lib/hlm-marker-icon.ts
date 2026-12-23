import { Directive } from '@angular/core';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmMarkerIcon],hlm-marker-icon',
	exportAs: 'hlmMarkerIcon',
	host: {
		'data-slot': 'marker-icon',
		'aria-hidden': 'true',
	},
})
export class HlmMarkerIcon {
	constructor() {
		classes("spartan-marker-icon [&_ng-icon:not([class*='text-'])]:text-[length:--spacing(4)]");
	}
}
