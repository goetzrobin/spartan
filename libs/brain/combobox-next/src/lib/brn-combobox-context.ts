import type { BrnFormControlRef } from '@spartan-ng/brain/form-control-next';
import { brnSelectStringLabel, brnSelectStringValue } from '@spartan-ng/brain/select-next';
import { brnComboboxMatch, brnComboboxTextEquals } from './brn-combobox-matching';
import { type BrnComboboxOptions, brnComboboxEqualityOf } from './brn-combobox-options';
import type { BrnComboboxItemRef } from './brn-combobox-runner';
import { brnComboboxCollectionLabel } from './model/brn-combobox-items';
import type { BrnComboboxContext } from './model/brn-combobox-model';

export function brnComboboxContextOf(
	options: BrnComboboxOptions,
	control: Pick<BrnFormControlRef<unknown>, 'disabled' | 'readonly'>,
	collection: readonly unknown[],
): BrnComboboxContext<BrnComboboxItemRef, unknown> {
	const equal = brnComboboxEqualityOf(options.isItemEqualToValue());
	const matching = options.matching();
	const inputValue = options.inputValue();
	return {
		disabled: control.disabled(),
		readOnly: control.readonly(),
		autoHighlight: options.autoHighlight(),
		highlightItemOnHover: options.highlightItemOnHover(),
		keepHighlight: options.keepHighlight(),
		loopFocus: options.loopFocus(),
		skipDisabledItems: options.skipDisabledItems(),
		jumpKeys: options.jumpKeys(),
		openOnInputClick: options.openOnInputClick(),
		inputValue: inputValue === undefined ? { kind: 'own' } : { kind: 'given', value: inputValue },
		inputValueSeeded: (inputValue ?? options.defaultInputValue()) !== undefined,
		limit: options.items() === null ? null : options.limit(),
		normalizeQuery: (text) => text.trim(),
		textEquals: brnComboboxTextEquals,
		match: (entries, query) => brnComboboxMatch(entries, query, matching),
		isItemEqualToValue: equal,
		itemToStringLabel: (value) =>
			brnComboboxCollectionLabel(options.items(), value, equal, () =>
				brnSelectStringLabel(value, options.itemToStringLabel()),
			),
		itemToStringValue: (value) => brnSelectStringValue(value, options.itemToStringValue()),
		collection: options.items() === null ? null : collection,
	};
}
