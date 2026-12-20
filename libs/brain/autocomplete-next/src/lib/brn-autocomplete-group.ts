import { Directive, computed, contentChildren, inject, input } from '@angular/core';
import { BrnPopoverIds } from '@spartan-ng/brain/popover-next';
import { BrnAutocompleteStore } from './brn-autocomplete-store';

const BRN_AUTOCOMPLETE_GROUP_LABEL_OUTSIDE_GROUP =
	'BrnAutocomplete: brnAutocompleteGroupLabel must be placed inside an element with brnAutocompleteGroup. ' +
	'The label names the group it is placed in. ' +
	'Fix: wrap it and its items in an element with `brnAutocompleteGroup`.';

@Directive({
	selector: '[brnAutocompleteGroupLabel]',
	exportAs: 'brnAutocompleteGroupLabel',
	host: {
		'[id]': 'labelId()',
		'[attr.aria-hidden]': 'ariaHidden()',
	},
})
export class BrnAutocompleteGroupLabel {
	public readonly id = input<string | undefined>(undefined);
	public readonly ariaHidden = input<string | null | undefined>('true', { alias: 'aria-hidden' });

	private readonly _generatedId = inject(BrnPopoverIds).next('autocomplete-group-label');
	public readonly group = brnRequiredAutocompleteGroup();
	public readonly labelId = computed(() => this.id() || this._generatedId);
}

function brnRequiredAutocompleteGroup(): BrnAutocompleteGroup {
	const group = inject(BrnAutocompleteGroup, { optional: true });
	if (group === null) throw new Error(BRN_AUTOCOMPLETE_GROUP_LABEL_OUTSIDE_GROUP);
	return group;
}

@Directive({
	selector: '[brnAutocompleteGroup]',
	exportAs: 'brnAutocompleteGroup',
	host: {
		role: 'group',
		'[attr.aria-labelledby]': 'labelId()',
		'[attr.hidden]': '_store.groupHidden(key) ? "" : null',
	},
})
export class BrnAutocompleteGroup {
	protected readonly _store = inject(BrnAutocompleteStore);
	public readonly key = inject(BrnPopoverIds).next('autocomplete-group');
	private readonly _labels = contentChildren(BrnAutocompleteGroupLabel, { descendants: true });
	public readonly labelId = computed(
		() =>
			this._labels()
				.filter((label) => label.group === this)
				.at(-1)
				?.labelId() ?? null,
	);
}
