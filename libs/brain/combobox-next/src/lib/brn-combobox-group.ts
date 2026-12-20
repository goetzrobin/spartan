import { Directive, computed, contentChildren, inject, input } from '@angular/core';
import { BrnPopoverIds } from '@spartan-ng/brain/popover-next';
import { BrnComboboxStore } from './brn-combobox-store';

@Directive({
	selector: '[brnComboboxGroupLabel]',
	exportAs: 'brnComboboxGroupLabel',
	host: {
		'[id]': 'labelId()',
		'[attr.aria-hidden]': 'ariaHidden()',
	},
})
export class BrnComboboxGroupLabel {
	public readonly id = input<string | undefined>(undefined);
	public readonly ariaHidden = input<string | null | undefined>('true', { alias: 'aria-hidden' });

	private readonly _generatedId = inject(BrnPopoverIds).next('combobox-group-label');
	public readonly group = brnRequiredComboboxGroup();
	public readonly labelId = computed(() => this.id() || this._generatedId);
}

function brnRequiredComboboxGroup(): BrnComboboxGroup {
	const group = inject(BrnComboboxGroup, { optional: true });
	if (group === null) {
		throw new Error(
			'BrnCombobox: brnComboboxGroupLabel must be placed inside an element with brnComboboxGroup. ' +
				'The label names the group it is placed in. ' +
				'Fix: wrap it and its items in an element with `brnComboboxGroup`.',
		);
	}
	return group;
}

@Directive({
	selector: '[brnComboboxGroup]',
	exportAs: 'brnComboboxGroup',
	host: {
		role: 'group',
		'[attr.aria-labelledby]': 'labelId()',
		'[attr.hidden]': '_store.groupHidden(key) ? "" : null',
	},
})
export class BrnComboboxGroup {
	protected readonly _store = inject(BrnComboboxStore);
	public readonly items = input<readonly unknown[] | undefined>(undefined);
	public readonly key = inject(BrnPopoverIds).next('combobox-group');
	private readonly _labels = contentChildren(BrnComboboxGroupLabel, { descendants: true });
	public readonly labelId = computed(
		() =>
			this._labels()
				.filter((label) => label.group === this)
				.at(-1)
				?.labelId() ?? null,
	);
}
