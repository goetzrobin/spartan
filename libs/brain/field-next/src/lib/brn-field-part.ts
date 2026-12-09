import { computed, inject, type Signal } from '@angular/core';
import { BRN_FIELD, BRN_FIELD_ITEM } from './brn-field-token';
import { brnFieldDetachedFacts, brnFieldFactsFor, type BrnFieldScope } from './model/brn-field-scope';
import { type BrnFieldFacts, brnFieldMarks, type BrnFieldMarks } from './model/brn-field-views';

export const BRN_FIELD_PART_HOST = {
	'[attr.data-disabled]': 'marks().disabled',
	'[attr.data-touched]': 'marks().touched',
	'[attr.data-dirty]': 'marks().dirty',
	'[attr.data-valid]': 'marks().valid',
	'[attr.data-invalid]': 'marks().invalid',
	'[attr.data-filled]': 'marks().filled',
	'[attr.data-focused]': 'marks().focused',
} as const;

export interface BrnFieldPart {
	readonly facts: Signal<BrnFieldFacts>;
	readonly marks: Signal<BrnFieldMarks>;
}

export type BrnFieldPartScope = (itemDisabled: boolean) => BrnFieldScope;

export const BRN_FIELD_ITEM_SCOPE: BrnFieldPartScope = (itemDisabled) => ({ kind: 'item', itemDisabled });

export function brnFieldPart(
	scopeOf: BrnFieldPartScope = BRN_FIELD_ITEM_SCOPE,
	itemDisabled: Signal<boolean> | null = null,
): BrnFieldPart {
	const field = inject(BRN_FIELD, { optional: true });
	const item = inject(BRN_FIELD_ITEM, { optional: true, skipSelf: true });
	const disabled = itemDisabled ?? computed(() => item?.disabled() ?? false);
	const facts = computed<BrnFieldFacts>(() => {
		const scope = scopeOf(disabled());
		return field === null ? brnFieldDetachedFacts(scope) : brnFieldFactsFor(field.state(), field.context(), scope);
	});
	return { facts, marks: computed(() => brnFieldMarks(facts())) };
}
