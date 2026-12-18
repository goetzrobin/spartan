import type {
	BrnSelectCommand,
	BrnSelectContext,
	BrnSelectEvent,
	BrnSelectLive,
	BrnSelectStep,
} from './brn-select-model';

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

export function brnSelectTypeaheadStart<Key, Value>(state: BrnSelectLive<Key, Value>, highlighted: Key | null): number {
	const selected = indexOf(state, state.anchor);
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
	if (!brnSelectTypeaheadEnabled(state, context)) return { state, commands: [], result: { handled: false } };
	const typing = state.typeahead !== null && context.typeahead.typing(state.typeahead, event.at);
	const labels = state.entries.map((entry) => (entry.disabled ? null : entry.label));
	const step = context.typeahead.step(
		state.typeahead,
		event.key,
		event.at,
		labels,
		brnSelectTypeaheadStart(state, event.highlighted),
	);
	const space = event.key === ' ';
	return {
		state: { ...state, typeahead: step.state },
		commands: matched(state, step.match),
		result: { handled: space ? typing : state.kind === 'open' },
	};
}

export function brnSelectTypeaheadSettled<Key, Value>(
	before: BrnSelectLive<Key, Value>,
	after: BrnSelectLive<Key, Value>,
): BrnSelectLive<Key, Value> {
	const openBefore = before.kind === 'open';
	const openAfter = after.kind === 'open';
	if (openBefore === openAfter && before.anchor === after.anchor) return after;
	if (!openAfter && after.anchor !== null) return after;
	return { ...after, typeahead: null };
}
