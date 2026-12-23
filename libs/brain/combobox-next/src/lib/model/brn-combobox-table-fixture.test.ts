import type { BrnFilterResult } from '@spartan-ng/brain/filter-next';
import type { BrnSelectedValue } from '@spartan-ng/brain/select-next';
import { brnComboboxHighlightOf } from './brn-combobox-list';
import type {
	BrnComboboxClosingText,
	BrnComboboxCommand,
	BrnComboboxContext,
	BrnComboboxEntry,
	BrnComboboxEvent,
	BrnComboboxProposal,
	BrnComboboxState,
	BrnComboboxStep,
} from './brn-combobox-model';
import { brnComboboxVisibleEntries } from './brn-combobox-query';
import { brnInitialComboboxState, nextBrnComboboxState } from './brn-combobox-steps';

export type Key = string;
export type Value = string;
export type Cause = string;
export type State = BrnComboboxState<Key, Value, Cause>;
export type Event = BrnComboboxEvent<Key, Value, Cause>;
export type Step = BrnComboboxStep<Key, Value, Cause>;
export type Command = BrnComboboxCommand<Key, Value, Cause>;
export type Context = BrnComboboxContext<Key, Value>;
export type Entry = BrnComboboxEntry<Key, Value>;
function contains(entries: readonly Entry[], query: string): BrnFilterResult<Key> {
	const lower = query.toLocaleLowerCase();
	const keys = entries.filter((entry) => entry.label.toLocaleLowerCase().includes(lower)).map((entry) => entry.key);
	return { kind: 'matched', keys, sorted: false };
}

export const CONTEXT: Context = {
	disabled: false,
	readOnly: false,
	autoHighlight: 'off',
	highlightItemOnHover: true,
	keepHighlight: false,
	loopFocus: true,
	skipDisabledItems: false,
	jumpKeys: false,
	openOnInputClick: true,
	inputValue: { kind: 'own' },
	inputValueSeeded: false,
	limit: null,
	normalizeQuery: (text) => text.trim(),
	textEquals: (a, b) => a.toLowerCase() === b.toLowerCase(),
	match: contains,
	isItemEqualToValue: (item, value) => Object.is(item, value),
	itemToStringLabel: (value) => value,
	itemToStringValue: (value) => value,
	collection: null,
};

export const IN_POPUP: Event = { type: 'input-registered', placement: 'in-popup' };
export const BESIDE: Event = { type: 'input-registered', placement: 'beside-trigger' };

export function entry(key: Key, label: string, disabled = false, group: string | null = null): Entry {
	return { key, value: label, label, disabled, group };
}

export function single(value: Value | null): BrnSelectedValue<Value> {
	return { kind: 'single', value };
}

export function multiple(...values: Value[]): BrnSelectedValue<Value> {
	return { kind: 'multiple', values };
}

export const ENTRIES: readonly Entry[] = [
	entry('a', 'Apple'),
	entry('b', 'Banana'),
	entry('c', 'Cherry'),
	entry('d', 'Date', true),
];

export function given(value: string): Partial<Context> {
	return { inputValue: { kind: 'given', value }, inputValueSeeded: true };
}

export function step(state: State, event: Event, context: Partial<Context> = {}): Step {
	return nextBrnComboboxState(state, event, { ...CONTEXT, ...context });
}

export function after(state: State, events: readonly Event[], context: Partial<Context> = {}): State {
	return events.reduce((current, event) => step(current, event, context).state, state);
}

export function added(item: Entry, order: readonly Key[] = []): Event {
	const position = order.indexOf(item.key);
	return { type: 'item-added', entry: item, follows: (other) => position === -1 || order.indexOf(other) < position };
}

export function listed(value: BrnSelectedValue<Value>, context: Partial<Context> = {}, entries = ENTRIES): State {
	const initial = brnInitialComboboxState<Key, Value, Cause>(value, null, { ...CONTEXT, ...context });
	return after(initial, [BESIDE, ...entries.map((item) => added(item))], context);
}

export function opened(value: BrnSelectedValue<Value>, context: Partial<Context> = {}): State {
	return after(listed(value, context), [{ type: 'popup-opened', modality: 'pointer', by: 'program' }], context);
}

export const stateKinds = ['closed', 'open', 'closing', 'destroyed'] as const satisfies readonly State['kind'][];
export const everyKindIsListed: [State['kind']] extends [(typeof stateKinds)[number]] ? true : never = true;

function valueOf(value: BrnSelectedValue<Value>): string {
	return value.kind === 'single' ? String(value.value) : `[${value.values.join(' ')}]`;
}

function proposalOf(proposal: BrnComboboxProposal): string {
	return proposal.reason === 'item-press' ? `item-press(${proposal.outcome})` : proposal.reason;
}

function textOf(text: BrnComboboxClosingText): string {
	switch (text.kind) {
		case 'untouched': {
			return `untouched="${text.query}"`;
		}
		case 'left': {
			return `left="${text.text}"/"${text.query}"`;
		}
		case 'asking': {
			return `asking(${textOf(text.left)})`;
		}
		case 'released': {
			return `released-${text.query}`;
		}
	}
}

export function describeState(state: State): string {
	if (state.kind === 'destroyed') return 'destroyed';
	const highlight = brnComboboxHighlightOf(state);
	const visible = brnComboboxVisibleEntries(state, CONTEXT)
		.map((item, index) =>
			highlight.kind === 'item' && highlight.key === item.key ? `${item.key}*@${index}/${highlight.reason}` : item.key,
		)
		.join(' ');
	const parts = [state.kind, `"${state.inputValue}"`, `value=${valueOf(state.value)}`, `[${visible}]`];
	if (state.pending.kind === 'proposed') parts.push(`pending=${proposalOf(state.pending.proposal)}`);
	if (state.pending.kind === 'answered') parts.push(`pending=${proposalOf(state.pending.proposal)}/answered`);
	if (state.inputMode !== 'mirrors-label') parts.push(state.inputMode);
	if (state.inputPlacement === 'in-popup') parts.push('in-popup');
	if (state.typing !== 'none') parts.push(state.typing);
	if (state.mount === 'forced') parts.push('forced');
	if (state.list !== 'absent') parts.push(`list-${state.list}`);
	if (state.autofill.kind === 'awaiting') parts.push(`autofill="${state.autofill.value}"`);
	switch (state.kind) {
		case 'closed': {
			if (state.opening !== 'none') parts.push(`opening=${state.opening}`);
			break;
		}
		case 'open': {
			parts.push(state.modality);
			if (state.query === 'changed') parts.push('query-changed');
			if (state.pick.kind === 'clicking') parts.push(`clicking=${state.pick.key}/${state.pick.cause}`);
			if (state.opening.kind !== 'settled') parts.push(`${state.opening.kind}=${state.opening.at}`);
			break;
		}
		case 'closing': {
			parts.push(textOf(state.text));
			if (state.opening !== 'none') parts.push(`opening=${state.opening}`);
			break;
		}
	}
	return parts.join(' ');
}

export function describeCommand(command: Command): string {
	switch (command.type) {
		case 'propose-value': {
			return `propose ${valueOf(command.value)} ${command.reason} by ${command.cause ?? 'none'}`;
		}
		case 'propose-input-value': {
			return `input "${command.value}" ${command.reason}`;
		}
		case 'report-highlight': {
			return `report ${command.key ?? 'none'}@${command.index} ${command.reason}`;
		}
		case 'scroll-into-view': {
			return `scroll ${command.key}`;
		}
		case 'reset-scroll': {
			return 'reset scroll';
		}
		case 'move-caret': {
			return `caret ${command.to}`;
		}
		case 'focus-input': {
			return 'focus input';
		}
		case 'focus-chip': {
			return `focus chip ${command.index}`;
		}
		case 'rename-triggers': {
			return 'rename triggers';
		}
		case 'keep-mounted': {
			return `keep mounted ${command.keep}`;
		}
		case 'await-list-render': {
			return 'await list render';
		}
		case 'forward-focus': {
			return `forward focus ${command.to}`;
		}
	}
}

export function describeRequest(result: Step['result']): readonly string[] {
	switch (result.request.kind) {
		case 'none': {
			return [];
		}
		case 'open': {
			return [`open ${result.request.reason}`];
		}
		case 'close': {
			return [`close ${result.request.reason}`];
		}
		case 'press-highlighted': {
			return ['press highlighted'];
		}
		case 'item-press-close': {
			return [`item-press-close ${result.request.cause}`];
		}
	}
}

export function describeResult(result: Step['result']): string {
	if (result.preventDefault && result.stopPropagation) return 'consumed';
	if (result.preventDefault) return 'handled';
	return result.stopPropagation ? 'stopped' : '-';
}
