import { computed, inject, type Signal } from '@angular/core';
import { BRN_FIELD, BRN_FIELD_ITEM } from './brn-field-token';
import { BRN_FIELD_NO_FACTS, type BrnFieldFacts, brnFieldMarks, type BrnFieldMarks } from './model/brn-field-views';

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

export function brnFieldPart(ownDisabled: () => boolean = () => false): BrnFieldPart {
	const field = inject(BRN_FIELD, { optional: true });
	const item = inject(BRN_FIELD_ITEM, { optional: true, skipSelf: true });
	const facts = computed<BrnFieldFacts>(() => {
		const base = field?.facts() ?? BRN_FIELD_NO_FACTS;
		const disabled = base.disabled || (item?.disabled() ?? false) || ownDisabled();
		return { ...base, disabled, focused: base.focused && !disabled };
	});
	return { facts, marks: computed(() => brnFieldMarks(facts())) };
}
