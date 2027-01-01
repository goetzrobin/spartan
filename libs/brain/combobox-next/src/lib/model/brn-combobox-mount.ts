import type {
	BrnComboboxCommand,
	BrnComboboxContext,
	BrnComboboxEntry,
	BrnComboboxEvent,
	BrnComboboxListPresence,
	BrnComboboxLive,
	BrnComboboxState,
	BrnComboboxStep,
} from './brn-combobox-model';
import { brnComboboxIsItemEntry } from './brn-combobox-query';
import { brnComboboxStepped, brnComboboxUnchanged } from './brn-combobox-step';

type Live<Key, Value, Cause> = BrnComboboxLive<Key, Value, Cause>;
type Step<Key, Value, Cause> = BrnComboboxStep<Key, Value, Cause>;

export type BrnComboboxAutofillMatch = 'value' | 'serialized' | 'any';

export type BrnComboboxAutofillSource<Value> =
	| { readonly kind: 'in-collection'; readonly value: Value }
	| { readonly kind: 'in-list'; readonly value: Value }
	| { readonly kind: 'unknown' };

function listedEntry<Key, Value>(
	entries: readonly BrnComboboxEntry<Key, Value>[],
	value: string,
	context: BrnComboboxContext<Key, Value>,
	match: BrnComboboxAutofillMatch,
): BrnComboboxEntry<Key, Value> | null {
	const wanted = value.toLowerCase();
	const items = entries.filter(brnComboboxIsItemEntry);
	const byValue = items.find((entry) => context.itemToStringValue(entry.value).toLowerCase() === wanted);
	const byLabel = items.find((entry) => context.itemToStringLabel(entry.value).toLowerCase() === wanted);
	const byText = items.find((entry) => entry.label.toLowerCase() === wanted);
	switch (match) {
		case 'value': {
			return byValue ?? null;
		}
		case 'serialized': {
			return byValue ?? byLabel ?? null;
		}
		case 'any': {
			return byValue ?? byLabel ?? byText ?? null;
		}
	}
}

export function brnComboboxAutofillSourceOf<Key, Value>(
	entries: readonly BrnComboboxEntry<Key, Value>[],
	value: string,
	context: BrnComboboxContext<Key, Value>,
	match: BrnComboboxAutofillMatch,
): BrnComboboxAutofillSource<Value> {
	const wanted = value.toLowerCase();
	const collection = context.collection ?? [];
	const known =
		collection.find((item) => context.itemToStringValue(item).toLowerCase() === wanted) ??
		collection.find((item) => context.itemToStringLabel(item).toLowerCase() === wanted);
	if (known !== undefined) return { kind: 'in-collection', value: known };
	const listed = listedEntry(entries, value, context, match);
	return listed === null ? { kind: 'unknown' } : { kind: 'in-list', value: listed.value };
}

export function brnComboboxForcedMounted<Key, Value, Cause>(state: BrnComboboxState<Key, Value, Cause>): boolean {
	return state.kind !== 'destroyed' && state.mount === 'forced';
}

export function brnComboboxForced<Key, Value, Cause>(
	state: Live<Key, Value, Cause>,
): {
	readonly state: Live<Key, Value, Cause>;
	readonly commands: readonly BrnComboboxCommand<Key, Value, never>[];
} {
	switch (state.mount) {
		case 'forced': {
			return { state, commands: [] };
		}
		case 'on-demand': {
			return { state: { ...state, mount: 'forced' }, commands: [{ type: 'keep-mounted', keep: true }] };
		}
	}
}

export function brnComboboxListPresent<Key, Value, Cause>(
	state: Live<Key, Value, Cause>,
	list: BrnComboboxListPresence,
): Step<Key, Value, Cause> {
	return state.list === list ? brnComboboxUnchanged(state) : brnComboboxStepped({ ...state, list });
}

function settledByLabels<Key, Value, Cause>(
	step: Step<Key, Value, Cause>,
	context: BrnComboboxContext<Key, Value>,
): Step<Key, Value, Cause> {
	if (step.state.kind === 'destroyed') return step;
	switch (step.state.list) {
		case 'absent':
		case 'rendering': {
			return settled(step, context, 'value');
		}
		case 'rendered': {
			return settled(step, context, 'serialized');
		}
	}
}

function settledAwaitingRender<Key, Value, Cause>(
	step: Step<Key, Value, Cause>,
	context: BrnComboboxContext<Key, Value>,
): Step<Key, Value, Cause> {
	const byValue = settled(step, context, 'value');
	const state = byValue.state;
	if (state.kind === 'destroyed') return byValue;
	switch (state.list) {
		case 'absent':
		case 'rendering': {
			return byValue;
		}
		case 'rendered': {
			const commands = [...byValue.commands, { type: 'await-list-render' } as const];
			return { ...byValue, state: { ...state, list: 'rendering' }, commands };
		}
	}
}

function settled<Key, Value, Cause>(
	step: Step<Key, Value, Cause>,
	context: BrnComboboxContext<Key, Value>,
	match: BrnComboboxAutofillMatch,
): Step<Key, Value, Cause> {
	const state = step.state;
	if (state.kind === 'destroyed' || state.autofill.kind === 'none' || state.value.kind !== 'single') return step;
	const source = brnComboboxAutofillSourceOf(state.entries, state.autofill.value, context, match);
	if (source.kind === 'unknown') return step;
	const value = { kind: 'single', value: source.value } as const;
	return {
		...step,
		state: { ...state, autofill: { kind: 'none' }, pending: { kind: 'proposed', proposal: { reason: 'none' }, value } },
		commands: [...step.commands, { type: 'propose-value', value, reason: 'none', cause: null }],
	};
}

function listsItem<Key, Value, Cause>(state: BrnComboboxState<Key, Value, Cause>, key: Key): boolean {
	return state.kind !== 'destroyed' && state.entries.some((entry) => entry.key === key);
}

export function brnComboboxAutofillSettled<Key, Value, Cause>(
	step: Step<Key, Value, Cause>,
	event: BrnComboboxEvent<Key, Value, Cause>,
	context: BrnComboboxContext<Key, Value>,
): Step<Key, Value, Cause> {
	switch (event.type) {
		case 'item-changed': {
			return listsItem(step.state, event.entry.key) ? settledAwaitingRender(step, context) : step;
		}
		case 'item-added':
		case 'collection-changed':
		case 'labels-changed': {
			return settledAwaitingRender(step, context);
		}
		case 'list-changes-rendered': {
			return settledByLabels(step, context);
		}
		case 'list-rendered': {
			return settled(step, context, 'serialized');
		}
		case 'popup-opened': {
			return settled(step, context, 'any');
		}
		case 'value-changed': {
			const state = step.state;
			if (state.kind === 'destroyed' || state.autofill.kind === 'none') return step;
			return { ...step, state: { ...state, autofill: { kind: 'none' } } };
		}
		case 'item-removed':
		case 'list-removed':
		case 'matching-changed':
		case 'mode-changed':
		case 'value-settled':
		case 'input-value-changed':
		case 'input-value-seeded':
		case 'input-value-input-changed':
		case 'input-edited':
		case 'composition-ended':
		case 'key-pressed':
		case 'chip-key-pressed':
		case 'input-registered':
		case 'input-pressed':
		case 'trigger-pressed':
		case 'input-area-pressed':
		case 'trigger-key-pressed':
		case 'trigger-approached':
		case 'item-hovered':
		case 'items-left':
		case 'item-pressed':
		case 'item-link-pressed':
		case 'list-enter-pressed':
		case 'hidden-input-autofilled':
		case 'hidden-input-focused':
		case 'clear-pressed':
		case 'chip-remove-pressed':
		case 'open-granted':
		case 'open-refused':
		case 'popup-closed':
		case 'popup-hidden':
		case 'destroyed': {
			return step;
		}
	}
}
