import { computed, Directive, input } from '@angular/core';
import { brnOptionalBoolean } from '@spartan-ng/brain/core';
import { type BrnSeparatorOrientation, injectBrnSeparatorConfig } from './brn-separator.token';

@Directive({
	selector: '[brnSeparator],brn-separator',
	exportAs: 'brnSeparator',
	host: {
		'[attr.role]': '_decorative() ? "none" : "separator"',
		'[attr.aria-orientation]': '_decorative() ? null : orientation()',
		'[attr.data-orientation]': 'orientation()',
	},
})
export class BrnSeparator {
	private readonly _config = injectBrnSeparatorConfig();

	public readonly orientation = input<BrnSeparatorOrientation>(this._config.orientation);
	public readonly decorative = input<boolean | undefined, unknown>(undefined, { transform: brnOptionalBoolean });
	protected readonly _decorative = computed(() => this.decorative() ?? this._config.decorative);
}
