import type {
	BrnComboboxCommand,
	BrnComboboxContext,
	BrnComboboxEntry,
	BrnComboboxEvent,
	BrnComboboxLive,
	BrnComboboxState,
	BrnComboboxStep,
} from './brn-combobox-model';

type Live<Key, Value, Cause> = BrnComboboxLive<Key, Value, Cause>;
type Step<Key, Value, Cause> = BrnComboboxStep<Key, Value, Cause>;

export type BrnComboboxAutofillMatch = 'serialized' | 'any';

export function brnComboboxAutofillEntry<Key, Value>(
	entries: readonly BrnComboboxEntry<Key, Value>[],
	value: string,
	context: BrnComboboxContext<Key, Value>,
	match: BrnComboboxAutofillMatch = 'any',
): BrnComboboxEntry<Key, Value> | null {
	const wanted = value.toLowerCase();
	const serialized =
		entries.find((entry) => context.itemToStringValue(entry.value).toLowerCase() === wanted) ??
		entries.find((entry) => context.itemToStringLabel(entry.value).toLowerCase() === wanted);
	if (serialized !== undefined) return serialized;
	switch (match) {
		case 'serialized': {
			return null;
		}
		case 'any': {
			return entries.find((entry) => entry.label.toLowerCase() === wanted) ?? null;
		}
	}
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

function settled<Key, Value, Cause>(
	step: Step<Key, Value, Cause>,
	context: BrnComboboxContext<Key, Value>,
	match: BrnComboboxAutofillMatch,
): Step<Key, Value, Cause> {
	const state = step.state;
	if (state.kind === 'destroyed' || state.autofill.kind === 'none' || state.value.kind !== 'single') return step;
	const matched = brnComboboxAutofillEntry(state.entries, state.autofill.value, context, match);
	if (matched === null) return step;
	const value = { kind: 'single', value: matched.value } as const;
	return {
		...step,
		state: { ...state, autofill: { kind: 'none' }, pending: { kind: 'proposed', proposal: { reason: 'none' }, value } },
		commands: [...step.commands, { type: 'propose-value', value, reason: 'none', cause: null }],
	};
}

export function brnComboboxAutofillSettled<Key, Value, Cause>(
	step: Step<Key, Value, Cause>,
	event: BrnComboboxEvent<Key, Value, Cause>,
	context: BrnComboboxContext<Key, Value>,
): Step<Key, Value, Cause> {
	switch (event.type) {
		case 'item-added':
		case 'item-changed': {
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
		case 'matching-changed':
		case 'labels-changed':
		case 'mode-changed':
		case 'value-settled':
		case 'input-value-changed':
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
		case 'popup-closed':
		case 'popup-hidden':
		case 'destroyed': {
			return step;
		}
	}
}
