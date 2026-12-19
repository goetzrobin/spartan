import { brnFilterTrimQuery, brnFilterVisibleKeys } from './brn-filter-derived';
import { brnFilterContains } from './brn-filter-match';
import {
	type BrnFilterCommand,
	type BrnFilterContext,
	type BrnFilterEntry,
	type BrnFilterEvent,
	type BrnFilterHighlight,
	type BrnFilterKeyPress,
	type BrnFilterKeyResult,
	type BrnFilterMatching,
	type BrnFilterState,
	brnInitialFilterState,
} from './brn-filter-model';
import { nextBrnFilterState } from './brn-filter-steps';

export type Key = string;
export type State = BrnFilterState<Key>;
export type Event = BrnFilterEvent<Key>;
export type Row = State['kind'] | 'open/pointed';

export const COLLATOR = new Intl.Collator('en', { usage: 'search', sensitivity: 'base', ignorePunctuation: true });

export const MATCHING: BrnFilterMatching = { kind: 'test', test: brnFilterContains(COLLATOR) };

export const CONTEXT: BrnFilterContext = {
	autoHighlight: false,
	keepHighlight: false,
	highlightItemOnHover: true,
	loopFocus: true,
	skipDisabled: false,
	orientation: 'vertical',
	direction: 'ltr',
	limit: null,
	normalizeQuery: brnFilterTrimQuery,
	highlightFollows: 'position',
};

export function entry(key: Key, text: string | null, rest: Partial<BrnFilterEntry<Key>> = {}): BrnFilterEntry<Key> {
	return { key, text, keywords: [], group: null, disabled: false, retained: false, opensSubmenu: false, ...rest };
}

export function press(key: string, rest: Partial<BrnFilterKeyPress> = {}): BrnFilterKeyPress {
	return {
		key,
		modifiers: [],
		composing: false,
		caret: { kind: 'field', start: 1, end: 1, length: 1 },
		...rest,
	};
}

export function after(state: State, events: readonly Event[], context: BrnFilterContext = CONTEXT): State {
	return events.reduce((current, event) => nextBrnFilterState(current, event, context).state, state);
}

const listed = after(brnInitialFilterState<Key>('a', MATCHING), [
	{ type: 'group-registered', group: { key: 'fruit', parent: null, retained: false } },
	{ type: 'item-registered', entry: entry('a', 'Apple') },
	{ type: 'item-registered', entry: entry('b', 'Banana') },
	{ type: 'item-registered', entry: entry('c', 'Cherry') },
]);
const open = after(listed, [
	{ type: 'popup-opened', modality: 'keyboard', anchor: { kind: 'none' } },
	{ type: 'highlight-requested', key: 'b', reason: 'keyboard' },
]);

export const starts: Record<Row, State> = {
	closed: listed,
	open,
	'open/pointed': after(open, [{ type: 'item-hovered', key: 'a', pointerType: 'mouse', moved: true }]),
	closing: after(open, [{ type: 'popup-closed' }]),
	destroyed: { kind: 'destroyed' },
};

interface Sent {
	readonly event: Event;
	readonly context: Partial<BrnFilterContext>;
}

function sent(event: Event, context: Partial<BrnFilterContext> = {}): Sent {
	return { event, context };
}

export const columns = {
	'item-registered': sent({ type: 'item-registered', entry: entry('d', 'Date') }),
	'item-registered/unmatched': sent({ type: 'item-registered', entry: entry('e', 'Fig') }),
	'item-registered/known': sent({ type: 'item-registered', entry: entry('c', 'Carambola') }),
	'item-changed': sent({ type: 'item-changed', entry: entry('b', 'Blueberry') }),
	'item-changed/unknown': sent({ type: 'item-changed', entry: entry('z', 'Zucchini') }),
	'item-removed': sent({ type: 'item-removed', key: 'a' }),
	'item-removed/unknown': sent({ type: 'item-removed', key: 'z' }),
	'items-ordered': sent({ type: 'items-ordered', keys: ['c', 'b', 'a'] }),
	'items-input-changed': sent({ type: 'items-input-changed', entries: [entry('x', 'Papaya')], groups: [] }),
	'group-registered': sent({ type: 'group-registered', group: { key: 'nuts', parent: 'fruit', retained: false } }),
	'group-registered/known': sent({ type: 'group-registered', group: { key: 'fruit', parent: null, retained: false } }),
	'group-removed': sent({ type: 'group-removed', key: 'fruit' }),
	'group-removed/unknown': sent({ type: 'group-removed', key: 'nuts' }),
	'matching-input-changed': sent({ type: 'matching-input-changed', matching: { kind: 'off' } }),
	'matching-input-changed/same': sent({ type: 'matching-input-changed', matching: MATCHING }),
	'matching-input-changed/auto': sent(
		{ type: 'matching-input-changed', matching: { kind: 'test', test: (text) => text.startsWith('B') } },
		{ autoHighlight: true },
	),
	'value-changed': sent({ type: 'value-changed', value: 'ch' }),
	'value-changed/auto': sent({ type: 'value-changed', value: 'ch' }, { autoHighlight: true }),
	'value-changed/cleared': sent({ type: 'value-changed', value: '' }),
	'value-changed/no-match': sent({ type: 'value-changed', value: 'zzz' }),
	'change-accepted': sent({ type: 'change-accepted', value: 'ch', reason: 'input-change' }),
	'change-accepted/auto': sent(
		{ type: 'change-accepted', value: 'ch', reason: 'input-change' },
		{ autoHighlight: true },
	),
	'input-edited': sent({ type: 'input-edited', value: 'ch', composing: false }),
	'input-edited/empty': sent({ type: 'input-edited', value: '', composing: false }),
	'input-edited/composing': sent({ type: 'input-edited', value: 'ch', composing: true }),
	'composition-ended': sent({ type: 'composition-ended', value: 'ch' }),
	'key-pressed': sent({ type: 'key-pressed', press: press('ArrowDown') }),
	'key-pressed/wraps': sent({ type: 'key-pressed', press: press('ArrowDown') }, { autoHighlight: true }),
	'key-pressed/up': sent({ type: 'key-pressed', press: press('ArrowUp') }),
	'key-pressed/enter': sent({ type: 'key-pressed', press: press('Enter') }),
	'key-pressed/character': sent({ type: 'key-pressed', press: press('x') }),
	'key-pressed/escape': sent({ type: 'key-pressed', press: press('Escape') }),
	'key-pressed/shift-tab': sent({ type: 'key-pressed', press: press('Tab', { modifiers: ['Shift'] }) }),
	'key-pressed/composing': sent({ type: 'key-pressed', press: press('Enter', { composing: true }) }),
	'input-focused': sent({ type: 'input-focused', from: 'elsewhere', refocus: false }),
	'input-focused/from-item': sent({ type: 'input-focused', from: 'item', refocus: false }),
	'input-focused/refocus': sent({ type: 'input-focused', from: 'item', refocus: true }),
	'input-blurred': sent({ type: 'input-blurred' }),
	'input-pressed': sent({ type: 'input-pressed' }),
	'input-hovered': sent({ type: 'input-hovered' }),
	'list-pointed': sent({ type: 'list-pointed' }),
	'item-hovered': sent({ type: 'item-hovered', key: 'a', pointerType: 'mouse', moved: true }),
	'item-hovered/still': sent({ type: 'item-hovered', key: 'a', pointerType: 'mouse', moved: false }),
	'item-hovered/hidden': sent({ type: 'item-hovered', key: 'c', pointerType: 'mouse', moved: true }),
	'item-hovered/off': sent(
		{ type: 'item-hovered', key: 'a', pointerType: 'mouse', moved: true },
		{ highlightItemOnHover: false },
	),
	'items-left': sent({ type: 'items-left', pointerType: 'mouse', to: 'outside' }),
	'items-left/touch': sent({ type: 'items-left', pointerType: 'touch', to: 'outside' }),
	'items-left/another-item': sent({ type: 'items-left', pointerType: 'mouse', to: 'another-item' }),
	'items-left/keep': sent({ type: 'items-left', pointerType: 'mouse', to: 'outside' }, { keepHighlight: true }),
	'clear-pressed': sent({ type: 'clear-pressed' }),
	'popup-opened': sent({ type: 'popup-opened', modality: 'keyboard', anchor: { kind: 'first' } }),
	'popup-opened/pointer': sent({ type: 'popup-opened', modality: 'pointer', anchor: { kind: 'none' } }),
	'popup-opened/auto': sent(
		{ type: 'popup-opened', modality: 'pointer', anchor: { kind: 'none' } },
		{ autoHighlight: true },
	),
	'popup-closed': sent({ type: 'popup-closed' }),
	'popup-hidden': sent({ type: 'popup-hidden' }),
	'highlight-requested': sent({ type: 'highlight-requested', key: 'a', reason: 'none' }),
	'highlight-requested/none': sent({ type: 'highlight-requested', key: null, reason: 'none' }),
	'move-requested': sent({ type: 'move-requested', move: 'first' }),
	destroyed: sent({ type: 'destroyed' }),
} satisfies Record<string, Sent>;

export type ColumnName = keyof typeof columns;

function shown(key: Key, highlight: BrnFilterHighlight<Key>): string {
	if (highlight.kind === 'none' || highlight.key !== key) return key;
	return `${key}*@${highlight.index}/${highlight.reason}`;
}

function listOf(state: Exclude<State, { kind: 'destroyed' }>, highlight: BrnFilterHighlight<Key>): string {
	const visible = brnFilterVisibleKeys(state, null);
	const out = state.entries.filter((item) => !visible.includes(item.key)).map((item) => `~${item.key}`);
	const groups = state.groups.map((group) => (group.parent === null ? group.key : `${group.parent}>${group.key}`));
	const stray = highlight.kind === 'item' && !visible.includes(highlight.key) ? [`stray=${highlight.key}`] : [];
	return [
		`"${state.value}"`,
		`[${[...visible.map((key) => shown(key, highlight)), ...out].join(' ')}]`,
		state.result.kind,
		`by=${state.matching.kind}`,
		`groups=[${groups.join(' ')}]`,
		...stray,
	].join(' ');
}

export function describeState(state: State): string {
	switch (state.kind) {
		case 'destroyed': {
			return 'destroyed';
		}
		case 'closed': {
			return `closed ${listOf(state, { kind: 'none' })}`;
		}
		case 'closing': {
			return `closing ${listOf(state, state.highlight)} held="${state.held}"`;
		}
		case 'open': {
			const flags = [
				state.modality,
				...(state.inputFocusVisible ? ['ring'] : []),
				...(state.anchor.kind === 'none' ? [] : [`anchor=${state.anchor.kind}`]),
			];
			return `open ${listOf(state, state.highlight)} ${flags.join(' ')}`;
		}
	}
}

function describeCommand(command: BrnFilterCommand<Key>): string {
	switch (command.type) {
		case 'propose-value': {
			return `propose "${command.value}" ${command.reason}`;
		}
		case 'report-highlight': {
			return `report ${command.key ?? 'none'}@${command.index} ${command.reason}`;
		}
		case 'scroll-into-view': {
			return `scroll ${command.key}`;
		}
		case 'focus-input': {
			return 'focus input';
		}
		case 'activate-item': {
			return `activate ${command.key}`;
		}
		case 'release-item': {
			return `release ${command.key}`;
		}
	}
}

function describeResult(result: BrnFilterKeyResult): string {
	if (result.action === null) return '-';
	const flags = [...(result.preventDefault ? ['prevent'] : []), ...(result.stopPropagation ? ['stop'] : [])];
	return [result.action, ...flags].join('+');
}

export function rowOf(state: State): Row {
	if (state.kind !== 'open') return state.kind;
	return state.modality === 'pointer' ? 'open/pointed' : 'open';
}

export function outcomeOf(row: Row, column: ColumnName): string {
	const start = starts[row];
	const { event, context } = columns[column];
	const step = nextBrnFilterState(start, event, { ...CONTEXT, ...context });
	const same =
		JSON.stringify(step.state) === JSON.stringify(start) &&
		describeState(step.state) === describeState(start) &&
		(step.state.kind === 'destroyed' || start.kind === 'destroyed' || step.state.matching === start.matching);
	const commands = step.commands.map(describeCommand).join(', ') || '-';
	return `${same ? 'same' : describeState(step.state)} | ${describeResult(step.result)} | ${commands}`;
}
