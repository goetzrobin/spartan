import type { BrnToggleGroupContext, BrnToggleGroupState } from './brn-toggle-group-model';

type Equal<Value> = BrnToggleGroupContext<Value>['equal'];

export function brnToggleGroupIncludes<Value>(values: readonly Value[], value: Value, equal: Equal<Value>): boolean {
	return values.some((held) => equal(held, value));
}

export function brnToggleGroupValueAfter<Value>(
	values: readonly Value[],
	value: Value,
	pressed: boolean,
	multiple: boolean,
	equal: Equal<Value>,
): readonly Value[] {
	if (!multiple) return pressed ? [value] : [];
	const others = values.filter((held) => !equal(held, value));
	return pressed ? [...others, value] : others;
}

export function brnToggleGroupMultiple(state: BrnToggleGroupState<unknown>): boolean {
	switch (state.kind) {
		case 'live': {
			return state.multiple;
		}
		case 'destroyed': {
			return false;
		}
	}
}

export function brnToggleGroupReleasable<Value>(
	state: BrnToggleGroupState<unknown>,
	values: readonly Value[],
	value: Value,
	equal: Equal<Value>,
): boolean {
	switch (state.kind) {
		case 'destroyed': {
			return false;
		}
		case 'live': {
			if (state.nullable || !brnToggleGroupIncludes(values, value, equal)) return true;
			return brnToggleGroupValueAfter(values, value, false, state.multiple, equal).length > 0;
		}
	}
}

export const BRN_TOGGLE_GROUP_NO_VALUE: readonly unknown[] = [];

export function brnParseToggleGroupValue(raw: unknown): readonly unknown[] {
	if (raw === undefined || raw === null) return BRN_TOGGLE_GROUP_NO_VALUE;
	return Array.isArray(raw) ? (raw as readonly unknown[]) : [raw];
}

export function brnToggleGroupValuesEqual(a: readonly unknown[], b: readonly unknown[]): boolean {
	return a.length === b.length && a.every((value, index) => value === b[index]);
}

export function brnToggleGroupMark(present: boolean): '' | null {
	return present ? '' : null;
}
