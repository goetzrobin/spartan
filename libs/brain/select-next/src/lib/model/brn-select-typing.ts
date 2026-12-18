import { brnSelectAnchor } from './brn-select-derived';
import {
	type BrnSelectCommand,
	type BrnSelectContext,
	type BrnSelectEvent,
	type BrnSelectLive,
	type BrnSelectStep,
	brnSelectIgnored,
	brnSelectStepped,
} from './brn-select-model';
import { brnSelectFirstSelected } from './brn-select-selection';

type Typed<Key, Value> = Extract<BrnSelectEvent<Key, Value>, { readonly type: 'typed' }>;

function indexOf<Key, Value>(state: BrnSelectLive<Key, Value>, key: Key | null): number {
	return key === null ? -1 : state.entries.findIndex((entry) => entry.key === key);
}

export function brnSelectTypeaheadEnabled<Key, Value>(
	state: BrnSelectLive<Key, Value>,
	context: BrnSelectContext<Value>,
): boolean {
	if (context.disabled) return false;
	switch (state.kind) {
		case 'open': {
			return !context.filterable;
		}
		case 'closed':
		case 'closing': {
			return !context.readOnly && state.value.kind === 'single';
		}
	}
}

export function brnSelectTypeaheadStart<Key, Value>(
	state: BrnSelectLive<Key, Value>,
	highlighted: Key | null,
	context: BrnSelectContext<Value>,
): number {
	const selected = indexOf(state, brnSelectAnchor(state, context));
	return selected === -1 ? indexOf(state, highlighted) : selected;
}

function matched<Key, Value>(state: BrnSelectLive<Key, Value>, index: number): readonly BrnSelectCommand<Key, Value>[] {
	const entry = state.entries[index];
	if (entry === undefined) return [];
	switch (state.kind) {
		case 'open': {
			return [{ type: 'highlight-item', key: entry.key, reason: 'keyboard' }];
		}
		case 'closed':
		case 'closing': {
			return [{ type: 'propose-change', value: { kind: 'single', value: entry.value }, cause: 'none', toggled: null }];
		}
	}
}

export function brnSelectTyped<Key, Value>(
	state: BrnSelectLive<Key, Value>,
	event: Typed<Key, Value>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value> {
	if (!brnSelectTypeaheadEnabled(state, context)) return brnSelectIgnored(state);
	const typing = context.typeahead.typing(state.typeahead, event.at);
	const labels = state.entries.map((entry) => (entry.disabled ? null : entry.label));
	const step = context.typeahead.step(
		state.typeahead,
		event.key,
		event.at,
		labels,
		brnSelectTypeaheadStart(state, event.highlighted, context),
	);
	const handled = event.key === ' ' ? typing : state.kind === 'open';
	return brnSelectStepped({ ...state, typeahead: step.state }, matched(state, step.match), handled);
}

export function brnSelectTypeaheadWithoutSelection<Key, Value>(
	state: BrnSelectLive<Key, Value>,
	context: BrnSelectContext<Value>,
): BrnSelectLive<Key, Value> {
	const selected = brnSelectFirstSelected(state.entries, state.value, context) !== null;
	return selected ? state : { ...state, typeahead: context.typeahead.idle };
}
