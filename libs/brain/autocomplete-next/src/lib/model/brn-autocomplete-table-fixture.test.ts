import { brnAutocompleteVisibleEntries } from './brn-autocomplete-derived';
import { brnAutocompleteHighlightOf } from './brn-autocomplete-list';
import type {
	BrnAutocompleteCommand,
	BrnAutocompleteContext,
	BrnAutocompleteEntry,
	BrnAutocompleteEvent,
	BrnAutocompleteState,
	BrnAutocompleteStep,
} from './brn-autocomplete-model';
import { brnInitialAutocompleteState, nextBrnAutocompleteState } from './brn-autocomplete-steps';

export type Key = string;
export type Value = string;
export type Cause = string;
export type State = BrnAutocompleteState<Key, Value, Cause>;
export type Event = BrnAutocompleteEvent<Key, Value, Cause>;
export type Step = BrnAutocompleteStep<Key, Value, Cause>;
export type Command = BrnAutocompleteCommand<Key, Cause>;
export type Context = BrnAutocompleteContext<Key, Value>;
export type Entry = BrnAutocompleteEntry<Key, Value>;
export type Row =
	| State['kind']
	| 'closed/arrow-opening'
	| 'open/highlighted'
	| 'open/hovered'
	| 'open/typing'
	| 'open/picking'
	| 'open/awaiting-submit'
	| 'open/picking-awaiting-submit'
	| 'closing/awaiting-submit'
	| 'closed/awaiting-submit'
	| 'open/queried'
	| 'open/awaiting-items'
	| 'open/completing'
	| 'open/reordering'
	| 'open/requeried'
	| 'open/awaiting-render'
	| 'closing/awaiting-render'
	| 'closed/awaiting-render'
	| 'inline/highlighted'
	| 'inline/hovered'
	| 'inline/typing'
	| 'inline/queried'
	| 'inline/picking'
	| 'inline/requeried'
	| 'inline/reordering'
	| 'inline/awaiting-submit'
	| 'inline/completing'
	| 'closed/in-popup';

function contains(entries: readonly Entry[], query: string): readonly Entry[] {
	const lower = query.toLocaleLowerCase();
	return entries.filter((entry) => entry.label.toLocaleLowerCase().includes(lower));
}

export const CONTEXT: Context = {
	disabled: false,
	readOnly: false,
	mode: 'list',
	autoHighlight: 'off',
	highlightItemOnHover: true,
	keepHighlight: false,
	loopFocus: true,
	openOnInputClick: false,
	submitOnItemClick: false,
	normalizeQuery: (text) => text.trim(),
	rendered: contains,
};

export const BOTH: Partial<Context> = { mode: 'both' };

export function entry(key: Key, label: string, disabled = false): Entry {
	return { key, value: label, label, disabled, group: null };
}

export const ENTRIES: readonly Entry[] = [
	entry('a', 'Apple'),
	entry('b', 'Banana'),
	entry('c', 'Cherry'),
	entry('d', 'Date', true),
];

export function press(key: string, modifiers: readonly 'Shift'[] = [], composing = false): Event {
	return {
		type: 'key-pressed',
		press: { key, modifiers, composing, caret: { kind: 'field', start: 0, end: 0, length: 0 } },
		cause: 'key',
	};
}

export function step(state: State, event: Event, context: Partial<Context> = {}): Step {
	return nextBrnAutocompleteState(state, event, { ...CONTEXT, ...context });
}

export function after(state: State, events: readonly Event[], context: Partial<Context> = {}): State {
	return events.reduce((current, event) => step(current, event, context).state, state);
}

export function added(item: Entry, order: readonly Key[] = []): Event {
	const position = order.indexOf(item.key);
	return { type: 'item-added', entry: item, follows: (other) => position === -1 || order.indexOf(other) < position };
}

export const BESIDE_TRIGGER: Event = { type: 'input-registered', placement: 'beside-trigger' };

export function listed(value: string, context: Partial<Context> = {}): State {
	return after(
		brnInitialAutocompleteState<Key, Value, Cause>(value),
		[BESIDE_TRIGGER, ...ENTRIES.map((item) => added(item))],
		context,
	);
}

export const OPENED: Event = { type: 'popup-opened', modality: 'pointer' };

const open = after(listed('a'), [OPENED]);
const inline = after(listed('a'), [{ type: 'inline-changed', inline: true }]);
const awaitingRender = after(
	listed('a'),
	[
		{ type: 'input-registered', placement: 'in-popup' },
		OPENED,
		{ type: 'item-pressed', key: 'c', cause: 'click' },
		{ type: 'value-changed', value: 'Cherry' },
	],
	{ submitOnItemClick: true },
);

export const starts: Record<Row, State> = {
	closed: listed('a'),
	'closed/arrow-opening': after(listed('a'), [press('ArrowUp')]),
	open,
	'open/highlighted': after(open, [press('ArrowDown')]),
	'open/hovered': after(open, [
		{ type: 'item-hovered', key: 'a', pointerType: 'mouse', moved: true, cause: 'pointer' },
	]),
	'open/typing': after(open, [{ type: 'input-edited', value: 'an', typed: true, composing: false, cause: 'input' }]),
	'open/picking': after(open, [press('ArrowDown'), press('Enter')]),
	'open/awaiting-submit': after(open, [{ type: 'item-pressed', key: 'c', cause: 'click' }], {
		submitOnItemClick: true,
	}),
	'open/picking-awaiting-submit': after(open, [press('ArrowDown'), press('Enter')], { submitOnItemClick: true }),
	'closing/awaiting-submit': after(
		open,
		[{ type: 'item-pressed', key: 'c', cause: 'click' }, { type: 'popup-closed' }],
		{
			submitOnItemClick: true,
		},
	),
	'closed/awaiting-submit': after(
		open,
		[{ type: 'item-pressed', key: 'c', cause: 'click' }, { type: 'popup-closed' }, { type: 'popup-hidden' }],
		{ submitOnItemClick: true },
	),
	'open/queried': after(
		open,
		[
			{ type: 'input-edited', value: 'an', typed: true, composing: false, cause: 'input' },
			{ type: 'value-changed', value: 'an' },
		],
		{ autoHighlight: 'when-filtered' },
	),
	'open/awaiting-items': after(
		brnInitialAutocompleteState<Key, Value, Cause>('a'),
		[BESIDE_TRIGGER, press('ArrowDown'), OPENED],
		{
			autoHighlight: 'when-filtered',
		},
	),
	'open/completing': after(listed('a', BOTH), [OPENED, press('ArrowDown')], BOTH),
	'open/reordering': after(open, [press('ArrowDown'), added(entry('e', 'Avocado'), ['e', 'a', 'b', 'c', 'd'])]),
	'open/requeried': after(open, [press('ArrowDown'), { type: 'value-changed', value: 'ap' }]),
	closing: after(open, [press('ArrowDown'), { type: 'popup-closed' }]),
	'closed/in-popup': after(listed('a'), [{ type: 'input-registered', placement: 'in-popup' }]),
	inline,
	'open/awaiting-render': awaitingRender,
	'closing/awaiting-render': after(awaitingRender, [{ type: 'popup-closed' }]),
	'closed/awaiting-render': after(awaitingRender, [{ type: 'popup-closed' }, { type: 'popup-hidden' }]),
	'inline/highlighted': after(inline, [press('ArrowDown')]),
	'inline/hovered': after(inline, [
		{ type: 'item-hovered', key: 'a', pointerType: 'mouse', moved: true, cause: 'pointer' },
	]),
	'inline/typing': after(inline, [
		{ type: 'input-edited', value: 'an', typed: true, composing: false, cause: 'input' },
	]),
	'inline/queried': after(
		inline,
		[
			{ type: 'input-edited', value: 'an', typed: true, composing: false, cause: 'input' },
			{ type: 'value-changed', value: 'an' },
		],
		{ autoHighlight: 'when-filtered' },
	),
	'inline/picking': after(inline, [press('ArrowDown'), press('Enter')]),
	'inline/requeried': after(inline, [press('ArrowDown'), { type: 'value-changed', value: 'ap' }]),
	'inline/reordering': after(inline, [press('ArrowDown'), added(entry('e', 'Avocado'), ['e', 'a', 'b', 'c', 'd'])]),
	'inline/awaiting-submit': after(inline, [{ type: 'item-pressed', key: 'c', cause: 'click' }], {
		submitOnItemClick: true,
	}),
	'inline/completing': after(listed('a', BOTH), [{ type: 'inline-changed', inline: true }, press('ArrowDown')], BOTH),
	destroyed: { kind: 'destroyed' },
};

export const stateKinds = [
	'closed',
	'open',
	'closing',
	'inline',
	'destroyed',
] as const satisfies readonly State['kind'][];
export const everyKindIsListed: [State['kind']] extends [(typeof stateKinds)[number]] ? true : never = true;

export function describeState(state: State, context: Partial<Context>): string {
	if (state.kind === 'destroyed') return 'destroyed';
	const highlight = brnAutocompleteHighlightOf(state);
	const origin = highlight.kind === 'item' && highlight.origin === 'auto' ? '~auto' : '';
	const visible = brnAutocompleteVisibleEntries(state, { ...CONTEXT, ...context })
		.map((item, index) =>
			highlight.kind === 'item' && highlight.key === item.key
				? `${item.key}*@${index}/${highlight.reason}${origin}`
				: item.key,
		)
		.join(' ');
	const parts = [state.kind, `"${state.value}"`, `[${visible}]`];
	if (state.completion !== '') parts.push(`completes="${state.completion}"`);
	if (state.typing !== 'idle') parts.push(state.typing === 'typed' ? 'typing' : 'queried');
	if (state.submit.kind === 'awaiting-value') parts.push(`submits="${state.submit.value}"`);
	if (state.submit.kind === 'awaiting-render') parts.push(`submits-rendered="${state.submit.value}"`);
	if (state.inputPlacement === 'in-popup') parts.push('in-popup');
	switch (state.kind) {
		case 'closed': {
			if (state.opening !== 'none') parts.push(`opening=${state.opening}`);
			break;
		}
		case 'open': {
			parts.push(state.modality);
			if (state.pick.kind === 'clicking') parts.push(`clicking=${state.pick.key}`);
			if (state.opening.kind === 'awaiting-items') parts.push(`awaiting-items=${state.opening.at}`);
			if (state.reindex.kind !== 'settled') parts.push(`${state.reindex.kind}@${state.reindex.reported}`);
			break;
		}
		case 'closing': {
			break;
		}
		case 'inline': {
			parts.push(state.modality);
			if (state.pick.kind === 'clicking') parts.push(`clicking=${state.pick.key}`);
			if (state.reindex.kind !== 'settled') parts.push(`${state.reindex.kind}@${state.reindex.reported}`);
			break;
		}
	}
	return parts.join(' ');
}

export function rowOf(state: State): Row {
	if (state.kind === 'destroyed') return 'destroyed';
	if (state.kind !== 'inline' && state.submit.kind === 'awaiting-render') return `${state.kind}/awaiting-render`;
	const awaiting = state.submit.kind === 'awaiting-value';
	if (state.kind === 'closed') {
		if (awaiting) return 'closed/awaiting-submit';
		if (state.inputPlacement === 'in-popup') return 'closed/in-popup';
		return state.opening === 'none' ? 'closed' : 'closed/arrow-opening';
	}
	if (state.kind === 'closing') return awaiting ? 'closing/awaiting-submit' : 'closing';
	if (state.kind === 'inline') return inlineRowOf(state);
	if (state.pick.kind === 'clicking') return awaiting ? 'open/picking-awaiting-submit' : 'open/picking';
	if (state.reindex.kind === 'reordering') return 'open/reordering';
	if (state.reindex.kind === 'requeried') return 'open/requeried';
	if (awaiting) return 'open/awaiting-submit';
	if (state.typing === 'typed') return 'open/typing';
	if (state.typing === 'queried') return 'open/queried';
	if (state.opening.kind === 'awaiting-items') return 'open/awaiting-items';
	if (state.completion !== '') return 'open/completing';
	if (state.highlight.kind !== 'item') return 'open';
	return state.highlight.reason === 'pointer' ? 'open/hovered' : 'open/highlighted';
}

function inlineRowOf(state: Extract<State, { readonly kind: 'inline' }>): Row {
	if (state.pick.kind === 'clicking') return 'inline/picking';
	if (state.reindex.kind === 'reordering') return 'inline/reordering';
	if (state.reindex.kind === 'requeried') return 'inline/requeried';
	if (state.submit.kind === 'awaiting-value') return 'inline/awaiting-submit';
	if (state.typing === 'typed') return 'inline/typing';
	if (state.typing === 'queried') return 'inline/queried';
	if (state.completion !== '') return 'inline/completing';
	if (state.highlight.kind === 'item')
		return state.highlight.reason === 'pointer' ? 'inline/hovered' : 'inline/highlighted';
	return 'inline';
}
