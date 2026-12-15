import { Directive, input } from '@angular/core';
import { brnOptionalBoolean } from '@spartan-ng/brain/core';
import { type BrnSeparatorOrientation, injectBrnSeparatorSettings } from './brn-separator.token';

@Directive({
	selector: '[brnSeparator],brn-separator',
	exportAs: 'brnSeparator',
	host: {
		'[attr.role]': 'settings.decorative() ? "none" : "separator"',
		'[attr.aria-orientation]': 'settings.decorative() ? null : settings.orientation()',
		'[attr.data-orientation]': 'settings.orientation()',
	},
})
export class BrnSeparator {
	public readonly orientation = input<BrnSeparatorOrientation | undefined>(undefined);
	public readonly decorative = input<boolean | undefined, unknown>(undefined, { transform: brnOptionalBoolean });
	public readonly settings = injectBrnSeparatorSettings(this);
}
