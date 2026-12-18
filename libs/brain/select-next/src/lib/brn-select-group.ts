import { Directive, computed, contentChildren, inject, input } from '@angular/core';
import type { BrnOrientation } from '@spartan-ng/brain/core';
import { BrnPopoverIds } from '@spartan-ng/brain/popover-next';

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
	},
})
export class BrnSelectGroup {
	private readonly _labels = contentChildren(BrnSelectGroupLabel, { descendants: true });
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
		role: 'separator',
		'[attr.aria-orientation]': 'orientation()',
		'[attr.data-orientation]': 'orientation()',
	},
})
export class BrnSelectSeparator {
	public readonly orientation = input<BrnOrientation>('horizontal');
}
