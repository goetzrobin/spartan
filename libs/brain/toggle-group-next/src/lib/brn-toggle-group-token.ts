import type { BrnFormControlChangeDetails, BrnFormControlOptions } from '@spartan-ng/brain/form-control-next';
import {
	BRN_TOGGLE_GROUP_NO_VALUE,
	brnParseToggleGroupValue,
	brnToggleGroupValuesEqual,
} from './model/brn-toggle-group-views';

export type BrnToggleGroupChangeDetails<T = unknown> = BrnFormControlChangeDetails<readonly T[]>;

export type BrnToggleGroupCompare<T> = (a: T, b: T) => boolean;

export const BRN_TOGGLE_GROUP_CONTROL: Omit<BrnFormControlOptions<readonly unknown[]>, 'idPrefix'> = {
	empty: BRN_TOGGLE_GROUP_NO_VALUE,
	equalProposal: 'refused',
	parse: brnParseToggleGroupValue,
	equal: brnToggleGroupValuesEqual,
};

export const BRN_TOGGLE_GROUP_VALUELESS_ITEM =
	'A toggle inside a toggle group has no `value`, and the group has a `value` or a `defaultValue`. ' +
	'The toggle cannot be pressed by the group value. ' +
	'Fix: give every toggle in the group a `value` of the type the group value holds.';

export function brnToggleGroupSame(a: unknown, b: unknown): boolean {
	return a === b;
}
