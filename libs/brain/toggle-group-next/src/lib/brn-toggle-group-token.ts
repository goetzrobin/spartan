import { InjectionToken, type Provider } from '@angular/core';
import type { BrnFormControlChangeDetails, BrnFormControlOptions } from '@spartan-ng/brain/form-control-next';
import type { BrnOrientation } from '@spartan-ng/brain/resizable-next';
import {
	BRN_TOGGLE_GROUP_LOOP_FOCUS,
	BRN_TOGGLE_GROUP_MULTIPLE,
	BRN_TOGGLE_GROUP_NULLABLE,
	type BrnToggleGroupSettings,
} from './model/brn-toggle-group-model';
import { brnParseToggleGroupValue, brnToggleGroupValuesEqual } from './model/brn-toggle-group-views';

export type BrnToggleGroupChangeDetails<T = unknown> = BrnFormControlChangeDetails<readonly T[]>;

export type BrnToggleGroupCompare<T> = (a: T, b: T) => boolean;

export interface BrnToggleGroupConfig extends BrnToggleGroupSettings {
	readonly orientation: BrnOrientation;
	readonly loopFocus: boolean;
}

export const BRN_TOGGLE_GROUP_DEFAULT_CONFIG: BrnToggleGroupConfig = {
	multiple: BRN_TOGGLE_GROUP_MULTIPLE,
	nullable: BRN_TOGGLE_GROUP_NULLABLE,
	orientation: 'horizontal',
	loopFocus: BRN_TOGGLE_GROUP_LOOP_FOCUS,
};

export const BRN_TOGGLE_GROUP_CONFIG = new InjectionToken<BrnToggleGroupConfig>('BrnToggleGroupConfig', {
	providedIn: 'root',
	factory: () => BRN_TOGGLE_GROUP_DEFAULT_CONFIG,
});

export function provideBrnToggleGroupConfig(config: Partial<BrnToggleGroupConfig>): Provider {
	return { provide: BRN_TOGGLE_GROUP_CONFIG, useValue: { ...BRN_TOGGLE_GROUP_DEFAULT_CONFIG, ...config } };
}

export const BRN_TOGGLE_GROUP_NO_VALUE: readonly unknown[] = [];

export const BRN_TOGGLE_GROUP_CONTROL: Omit<BrnFormControlOptions<readonly unknown[]>, 'idPrefix'> = {
	empty: BRN_TOGGLE_GROUP_NO_VALUE,
	parse: brnParseToggleGroupValue,
	equal: brnToggleGroupValuesEqual,
};

export const BRN_TOGGLE_GROUP_VALUELESS_ITEM =
	'A toggle inside a toggle group has no `value`, and the group has a `value` or a `defaultValue`. The toggle cannot be pressed by the group value. Give every toggle in the group a `value` of the type the group value holds.';

export function brnToggleGroupSame(a: unknown, b: unknown): boolean {
	return a === b;
}
