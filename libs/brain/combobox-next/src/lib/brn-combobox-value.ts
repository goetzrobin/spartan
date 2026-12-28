import { ChangeDetectionStrategy, Component, Directive, computed, inject, input } from '@angular/core';
import { brnHasNullItemLabel, brnValueLabel } from '@spartan-ng/brain/core';
import type { BrnSelectItemToString } from '@spartan-ng/brain/select-next';
import { BRN_COMBOBOX_OPTIONS, brnComboboxEqualityOf } from './brn-combobox-options';
import { BrnComboboxStore } from './brn-combobox-store';
import { type BrnComboboxItems, brnComboboxCollectionLabel } from './model/brn-combobox-items';

type Items = BrnComboboxItems<unknown, unknown> | null;

export function brnComboboxValueLabel(
	value: unknown,
	items: Items,
	equal: (item: unknown, value: unknown) => boolean,
	itemToStringLabel: BrnSelectItemToString | undefined,
): string {
	const listed = items === null || items.accessors !== null ? undefined : items.data;
	return brnComboboxCollectionLabel(items, value, equal, () =>
		brnValueLabel(value ?? null, listed, itemToStringLabel as ((value: unknown) => string) | undefined),
	);
}

export function brnComboboxHasNullItemLabel(items: Items): boolean {
	return items !== null && items.accessors === null && brnHasNullItemLabel(items.data);
}

@Directive({
	selector: '[brnComboboxValueBase]',
})
export class BrnComboboxValueBase {
	public readonly placeholder = input<string | undefined>(undefined);

	private readonly _store = inject(BrnComboboxStore);
	private readonly _options = inject(BRN_COMBOBOX_OPTIONS);

	public readonly value = computed<unknown>(() =>
		this._store.multiple() ? this._store.selectedValues() : (this._store.control.value() ?? null),
	);
	public readonly text = computed(() => {
		const placeholder = this.placeholder();
		const items = this._options.items();
		if (!this._store.filled() && placeholder !== undefined && !brnComboboxHasNullItemLabel(items)) return placeholder;
		const equal = brnComboboxEqualityOf(this._options.isItemEqualToValue());
		const label = (value: unknown): string =>
			brnComboboxValueLabel(value, items, equal, this._options.itemToStringLabel());
		if (this._store.multiple()) return this._store.selectedValues().map(label).join(', ');
		return label(this._store.control.value());
	});
}

@Component({
	selector: 'brn-combobox-value,[brnComboboxValue]',
	exportAs: 'brnComboboxValue',
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [{ directive: BrnComboboxValueBase, inputs: ['placeholder'] }],
	template: '<ng-content>{{ text() }}</ng-content>',
})
export class BrnComboboxValue {
	private readonly _base = inject(BrnComboboxValueBase, { self: true });
	public readonly value = this._base.value;
	public readonly text = this._base.text;
}
