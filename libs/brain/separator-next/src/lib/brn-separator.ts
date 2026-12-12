import { booleanAttribute, Directive, input } from '@angular/core';
import { type BrnSeparatorOrientation, injectBrnSeparatorConfig } from './brn-separator.token';

@Directive({
	selector: '[brnSeparator],brn-separator',
	exportAs: 'brnSeparator',
	host: {
		'[attr.role]': 'decorative() ? "none" : "separator"',
		'[attr.aria-orientation]': 'decorative() ? null : orientation()',
		'[attr.data-orientation]': 'orientation()',
	},
})
export class BrnSeparator {
	private readonly _config = injectBrnSeparatorConfig();

	public readonly orientation = input<BrnSeparatorOrientation>(this._config.orientation);
	public readonly decorative = input<boolean, unknown>(this._config.decorative, { transform: booleanAttribute });
}
