import { Directive, computed, contentChildren, inject, input } from '@angular/core';
import type { BrnOrientation } from '@spartan-ng/brain/core';
import { BrnPopoverIds } from '@spartan-ng/brain/popover-next';

@Directive({
	selector: '[brnMenuGroupLabel]',
	exportAs: 'brnMenuGroupLabel',
	host: {
		role: 'presentation',
		'[id]': 'labelId()',
		'[attr.aria-hidden]': 'ariaHidden()',
	},
})
export class BrnMenuGroupLabel {
	public readonly id = input<string | undefined>(undefined);
	public readonly ariaHidden = input<string | null>('true', { alias: 'aria-hidden' });

	private readonly _generatedId = inject(BrnPopoverIds).next('menu-group-label');
	public readonly group = inject(BrnMenuGroup, { optional: true });
	public readonly labelId = computed(() => this.id() ?? this._generatedId);
}

@Directive({
	selector: '[brnMenuGroup]',
	exportAs: 'brnMenuGroup',
	host: {
		role: 'group',
		'[attr.aria-labelledby]': 'labelId()',
	},
})
export class BrnMenuGroup {
	private readonly _labels = contentChildren(BrnMenuGroupLabel, { descendants: true });
	public readonly labelId = computed(
		() =>
			this._labels()
				.filter((label) => label.group === this)
				.at(-1)
				?.labelId() ?? null,
	);
}

@Directive({
	selector: '[brnMenuSeparator]',
	exportAs: 'brnMenuSeparator',
	host: {
		role: 'separator',
		'[attr.aria-orientation]': 'orientation()',
		'[attr.data-orientation]': 'orientation()',
	},
})
export class BrnMenuSeparator {
	public readonly orientation = input<BrnOrientation>('horizontal');
}
