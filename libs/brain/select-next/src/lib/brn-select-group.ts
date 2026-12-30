import { Directive, computed, contentChildren, inject, input } from '@angular/core';
import type { BrnOrientation } from '@spartan-ng/brain/core';
import { BrnPopoverIds } from '@spartan-ng/brain/popover-next';
import { BrnSelectItem } from './brn-select-item';
import { injectBrnSelectStore } from './brn-select-parent';

@Directive({
	selector: '[brnSelectGroupLabel]',
	exportAs: 'brnSelectGroupLabel',
	host: {
		'[id]': 'labelId()',
		'[attr.aria-hidden]': 'ariaHidden()',
	},
})
export class BrnSelectGroupLabel {
	public readonly id = input<string | undefined>(undefined);
	public readonly ariaHidden = input<string | null | undefined>('true', { alias: 'aria-hidden' });

	private readonly _generatedId = inject(BrnPopoverIds).next('select-group-label');
	public readonly group = brnRequiredSelectGroup();
	public readonly labelId = computed(() => this.id() || this._generatedId);
}

function brnRequiredSelectGroup(): BrnSelectGroup {
	const group = inject(BrnSelectGroup, { optional: true });
	if (group === null) {
		throw new Error(
			'BrnSelect: brnSelectGroupLabel must be placed inside an element with brnSelectGroup. ' +
				'The label names the group it is placed in. ' +
				'Fix: wrap it and its items in an element with `brnSelectGroup`.',
		);
	}
	return group;
}

@Directive({
	selector: '[brnSelectGroup]',
	exportAs: 'brnSelectGroup',
	host: {
		role: 'group',
		'[attr.aria-labelledby]': 'labelId()',
		'[attr.hidden]': '_hidden() ? "" : null',
	},
})
export class BrnSelectGroup {
	private readonly _labels = contentChildren(BrnSelectGroupLabel, { descendants: true });
	private readonly _items = contentChildren(BrnSelectItem, { descendants: true });
	private readonly _select = injectBrnSelectStore('brnSelectGroup');
	protected readonly _hidden = computed(() => {
		const items = this._items();
		return this._select.filterable && items.length > 0 && items.every((item) => !this._select.shows(item));
	});
	public readonly labelId = computed(
		() =>
			this._labels()
				.filter((label) => label.group === this)
				.at(-1)
				?.labelId() ?? null,
	);
}

@Directive({
	selector: '[brnSelectSeparator]',
	exportAs: 'brnSelectSeparator',
	host: {
		role: 'presentation',
		'[attr.data-orientation]': 'orientation()',
	},
})
export class BrnSelectSeparator {
	public readonly orientation = input<BrnOrientation>('horizontal');
}
