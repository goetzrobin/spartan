import type {
	BrnSelectCommand,
	BrnSelectContext,
	BrnSelectEntry,
	BrnSelectLive,
	BrnSelectedValue,
} from './brn-select-model';
import { brnSelectInitialSingle } from './brn-select-phase';

type Entries<Key, Value> = readonly BrnSelectEntry<Key, Value>[];

export function brnSelectEqual<Value>(
	item: Value | null,
	value: Value | null,
	context: BrnSelectContext<Value>,
): boolean {
	if (item === null || value === null) return item === value;
	return context.isItemEqualToValue(item, value);
}

export function brnSelectIsSelected<Value>(
	value: BrnSelectedValue<Value>,
	item: Value,
	context: BrnSelectContext<Value>,
): boolean {
	switch (value.kind) {
		case 'single': {
			return brnSelectEqual(item, value.value, context);
		}
		case 'multiple': {
			return value.values.some((selected) => brnSelectEqual(item, selected, context));
		}
	}
}

export function brnSelectHasValue<Value>(value: BrnSelectedValue<Value>, context: BrnSelectContext<Value>): boolean {
	switch (value.kind) {
		case 'single': {
			return value.value !== null && context.itemToStringValue(value.value) !== '';
		}
		case 'multiple': {
			return value.values.length > 0;
		}
	}
}

export function brnSelectFormValues<Value>(
	value: BrnSelectedValue<Value>,
	context: BrnSelectContext<Value>,
): readonly string[] {
	switch (value.kind) {
		case 'single': {
			return [value.value === null ? '' : context.itemToStringValue(value.value)];
		}
		case 'multiple': {
			return value.values.map((selected) => context.itemToStringValue(selected));
		}
	}
}

export function brnSelectHasItem<Key, Value>(
	entries: Entries<Key, Value>,
	value: Value,
	context: BrnSelectContext<Value>,
): boolean {
	return entries.some((entry) => brnSelectEqual(entry.value, value, context));
}

export function brnSelectFirstSelected<Key, Value>(
	entries: Entries<Key, Value>,
	value: BrnSelectedValue<Value>,
	context: BrnSelectContext<Value>,
): Key | null {
	return entries.find((entry) => brnSelectIsSelected(value, entry.value, context))?.key ?? null;
}

export function brnSelectToggled<Value>(
	values: readonly Value[],
	item: Value,
	context: BrnSelectContext<Value>,
): readonly Value[] {
	const selected = values.some((value) => brnSelectEqual(item, value, context));
	return selected ? values.filter((value) => !brnSelectEqual(item, value, context)) : [...values, item];
}

export function brnSelectCommit<Key, Value, List, Mark, Part, Cause>(
	state: BrnSelectLive<Key, Value, List, Mark, Part>,
	entry: BrnSelectEntry<Key, Value>,
	cause: Cause,
	context: BrnSelectContext<Value>,
): readonly BrnSelectCommand<Key, Value, List, Mark, Part, Cause>[] {
	if (context.disabled || context.readOnly) return [];
	const reason = 'item-press';
	switch (state.value.kind) {
		case 'multiple': {
			const values = brnSelectToggled(state.value.values, entry.value, context);
			return [{ type: 'propose-change', value: { kind: 'multiple', values }, reason, cause, toggled: entry.key }];
		}
		case 'single': {
			return [{ type: 'propose-change', value: { kind: 'single', value: entry.value }, reason, cause, toggled: null }];
		}
	}
}

export function brnSelectCommitCloses<Key, Value, List, Mark, Part>(
	state: BrnSelectLive<Key, Value, List, Mark, Part>,
	context: BrnSelectContext<Value>,
): boolean {
	return !context.disabled && !context.readOnly && state.value.kind === 'single';
}

export function brnSelectAutofillMatch<Key, Value>(
	entries: Entries<Key, Value>,
	text: string,
	context: BrnSelectContext<Value>,
): BrnSelectEntry<Key, Value> | null {
	const wanted = text.toLowerCase();
	const serialized = entries.find(
		(entry) =>
			context.itemToStringValue(entry.value).toLowerCase() === wanted ||
			context.itemToStringLabel(entry.value).toLowerCase() === wanted,
	);
	return serialized ?? entries.find((entry) => entry.label?.toLowerCase() === wanted) ?? null;
}

export function brnSelectOrphanRepair<Key, Value, List, Mark, Part, Cause>(
	state: BrnSelectLive<Key, Value, List, Mark, Part>,
	context: BrnSelectContext<Value>,
): readonly BrnSelectCommand<Key, Value, List, Mark, Part, Cause>[] {
	const { entries } = state;
	if (context.filterable || entries.length === 0) return [];
	switch (state.value.kind) {
		case 'single': {
			const current = state.value.value;
			if (current === null || brnSelectHasItem(entries, current, context)) return [];
			const initial = brnSelectInitialSingle(state.initial);
			const value = initial !== null && brnSelectHasItem(entries, initial, context) ? initial : null;
			return [{ type: 'propose-change', value: { kind: 'single', value }, reason: 'none', cause: null, toggled: null }];
		}
		case 'multiple': {
			const values = state.value.values.filter((value) => brnSelectHasItem(entries, value, context));
			if (values.length === state.value.values.length) return [];
			return [
				{ type: 'propose-change', value: { kind: 'multiple', values }, reason: 'none', cause: null, toggled: null },
			];
		}
	}
}
