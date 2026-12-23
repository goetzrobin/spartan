import { brnComboboxMatch, brnComboboxRendered } from '@spartan-ng/brain/combobox-next';
import type { BrnFormControlRef } from '@spartan-ng/brain/form-control-next';
import type { BrnAutocompleteOptions } from './brn-autocomplete-options';
import type { BrnAutocompleteContext } from './model/brn-autocomplete-model';

export function brnAutocompleteContextOf<Key>(
	options: BrnAutocompleteOptions,
	control: Pick<BrnFormControlRef<unknown>, 'disabled' | 'readonly'>,
): BrnAutocompleteContext<Key, unknown> {
	const matching = options.matching();
	const limit = options.limit();
	return {
		disabled: control.disabled(),
		readOnly: control.readonly(),
		mode: options.mode(),
		autoHighlight: options.autoHighlight(),
		highlightItemOnHover: options.highlightItemOnHover(),
		keepHighlight: options.keepHighlight(),
		loopFocus: options.loopFocus(),
		skipDisabledItems: options.skipDisabledItems(),
		jumpKeys: options.jumpKeys(),
		openOnInputClick: options.openOnInputClick(),
		submitOnItemClick: options.submitOnItemClick(),
		normalizeQuery: (text) => text.trim(),
		rendered: (entries, query) =>
			brnComboboxRendered(
				entries,
				query === '' ? { kind: 'unfiltered' } : brnComboboxMatch(entries, query, matching),
				limit,
			),
	};
}
