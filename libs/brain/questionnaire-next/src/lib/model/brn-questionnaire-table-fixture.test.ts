import type {
	BrnQuestionnaireAnswerEntry,
	BrnQuestionnaireContext,
	BrnQuestionnaireData,
	BrnQuestionnaireEvent,
	BrnQuestionnaireItemEntry,
	BrnQuestionnaireState,
} from './brn-questionnaire-model';
import { nextBrnQuestionnaireState } from './brn-questionnaire-steps';

type State = BrnQuestionnaireState<string, string, string, string>;
type Event = BrnQuestionnaireEvent<string, string, string, string>;
type ItemEntry = BrnQuestionnaireItemEntry<string, string, string, string>;
type AnswerEntry = BrnQuestionnaireAnswerEntry<string, string>;

export const context: BrnQuestionnaireContext = {
	definitions: null,
	defaultItem: null,
	shortcuts: 'letters',
	nativeValidation: true,
	initialNavigation: false,
	shortcutsWithoutChoices: false,
};

function item(name: string, required: boolean, overrides: Partial<ItemEntry> = {}): ItemEntry {
	return {
		item: `item-${name}`,
		facts: { name, required, disabled: false, multiple: false, externallyInvalid: false },
		formDisabled: false,
		selected: [],
		defaults: [],
		skipped: false,
		attempted: false,
		written: { kind: 'none' },
		change: `change-${name}`,
		touch: `touch-${name}`,
		reported: 'unanswered',
		...overrides,
	};
}

function choice(itemName: string, value: string): AnswerEntry {
	return {
		answer: `${itemName}-${value}`,
		item: `item-${itemName}`,
		facts: { kind: 'choice', value, ownDisabled: false, defaultChecked: false, controlled: null },
		text: '',
		nativeValid: true,
		control: `${itemName}-${value}`,
	};
}

const typed: AnswerEntry = {
	answer: 'b-other',
	item: 'item-b',
	facts: { kind: 'input', ownDisabled: false, navigable: true, defaultValue: null, controlled: null },
	text: '',
	nativeValid: true,
	control: 'b-other',
};

const data: BrnQuestionnaireData<string, string, string, string> = {
	inputs: { kind: 'seen' },
	active: 'a',
	focus: null,
	items: [item('a', true), item('b', false)],
	answers: [choice('a', 'red'), choice('a', 'blue'), choice('b', 's'), typed],
	warned: [],
	render: { kind: 'idle' },
};

export const defined: BrnQuestionnaireContext = {
	...context,
	definitions: [
		{ name: 'a', required: false, choices: [{ value: 'red' }, { value: 'blue' }] },
		{ name: 'b', choices: [{ value: 's' }] },
	],
};

const keptTyped: AnswerEntry = {
	...typed,
	text: 'kept',
	facts: { kind: 'input', ownDisabled: false, navigable: true, defaultValue: null, controlled: 'kept' },
};

const controlled = { ...data, answers: data.answers.map((entry) => (entry === typed ? keptTyped : entry)) };

const answered = {
	...data,
	items: [item('a', true, { selected: ['a-red'], reported: 'answered' }), item('b', false)],
};

export const starts = {
	mounting: {
		kind: 'mounting',
		...data,
		inputs: { kind: 'pending' },
		active: null,
		items: [],
		answers: [],
		render: { kind: 'awaiting', check: true, restore: [] },
	},
	'mounting/seen': {
		kind: 'mounting',
		...data,
		active: null,
		render: { kind: 'awaiting', check: true, restore: [] },
	},
	ready: { kind: 'ready', ...data },
	'ready/answered': { kind: 'ready', ...answered },
	'ready/last': { kind: 'ready', ...answered, active: 'b' },
	'ready/defined': { kind: 'ready', ...data },
	'ready/due': { kind: 'ready', ...data, render: { kind: 'awaiting', check: true, restore: [] } },
	'ready/restore': { kind: 'ready', ...controlled, render: { kind: 'awaiting', check: false, restore: ['b-other'] } },
	'ready/controlled': { kind: 'ready', ...controlled },
	'ready/due+restore': {
		kind: 'ready',
		...controlled,
		render: { kind: 'awaiting', check: true, restore: ['b-other'] },
	},
	destroyed: { kind: 'destroyed' },
} satisfies Record<string, State>;

const onRed = { kind: 'answer', answer: 'a-red', textEntry: false, radio: true } as const;
const onItem = { kind: 'item', item: 'item-a' } as const;

export const columns = {
	rendered: { type: 'rendered' },
	'render-awaited': { type: 'render-awaited' },
	'inputs-changed': { type: 'inputs-changed', item: { kind: 'set', name: 'b' } },
	'inputs-changed/unchanged': { type: 'inputs-changed', item: { kind: 'unchanged' } },
	'item-added': {
		type: 'item-added',
		item: 'item-c',
		index: 2,
		facts: { name: 'c', required: false, disabled: false, multiple: false, externallyInvalid: false },
	},
	'item-placed': { type: 'item-placed', item: 'item-b', index: 0 },
	'item-removed': { type: 'item-removed', item: 'item-b' },
	'item-facts-changed': {
		type: 'item-facts-changed',
		item: 'item-a',
		facts: { name: 'a', required: true, disabled: false, multiple: true, externallyInvalid: false },
	},
	'item-focus-left': { type: 'item-focus-left', item: 'item-a' },
	'answer-added': {
		type: 'answer-added',
		answer: 'a-green',
		item: 'item-a',
		index: 2,
		facts: { kind: 'choice', value: 'green', ownDisabled: false, defaultChecked: true, controlled: null },
		text: '',
	},
	'answer-removed': { type: 'answer-removed', answer: 'a-red' },
	'control-attached': { type: 'control-attached', answer: 'a-red', control: 'a-red-input' },
	'control-detached': { type: 'control-detached', answer: 'a-red' },
	'answer-facts-changed': {
		type: 'answer-facts-changed',
		answer: 'a-blue',
		facts: { kind: 'choice', value: 'blue', ownDisabled: false, defaultChecked: false, controlled: true },
	},
	'choice-toggled': { type: 'choice-toggled', answer: 'a-blue', checked: true },
	'input-typed': { type: 'input-typed', answer: 'b-other', text: 'teal', nativeValid: true },
	'input-validity-read': { type: 'input-validity-read', answer: 'b-other', nativeValid: false },
	'value-written': { type: 'value-written', item: 'item-a', value: 'blue' },
	'change-registered': { type: 'change-registered', item: 'item-a', change: 'change-new' },
	'touch-registered': { type: 'touch-registered', item: 'item-a', touch: 'touch-new' },
	'form-disabled-set': { type: 'form-disabled-set', item: 'item-a', disabled: true },
	'previous-pressed': { type: 'previous-pressed' },
	'next-pressed': { type: 'next-pressed' },
	'skip-pressed': { type: 'skip-pressed' },
	submitted: { type: 'submitted' },
	reset: { type: 'reset' },
	'confirm-key-pressed': { type: 'confirm-key-pressed', repeat: false },
	'vertical-arrow-pressed': { type: 'vertical-arrow-pressed', step: 'next', target: onItem },
	'horizontal-arrow-pressed': { type: 'horizontal-arrow-pressed', step: 'next', repeat: false, target: onItem },
	'enter-pressed': { type: 'enter-pressed', repeat: false, target: onRed },
	'shortcut-pressed': { type: 'shortcut-pressed', shortcut: 'B', repeat: false, target: onItem },
	destroyed: { type: 'destroyed' },
} satisfies Record<string, Event>;

export type Row = keyof typeof starts;
export type Column = keyof typeof columns;

function labelOf(state: State): string {
	switch (state.kind) {
		case 'destroyed': {
			return 'destroyed';
		}
		case 'mounting':
		case 'ready': {
			const items = state.items
				.map(
					(entry) =>
						`${entry.facts.name}[${entry.selected.join(',')}]${entry.skipped ? 'skip' : ''}${entry.attempted ? '!' : ''}`,
				)
				.join(' ');
			const focus = state.focus === null ? 'none' : `${state.focus.name}:${state.focus.target}`;
			const label = `${state.kind}/${state.inputs.kind} | active ${state.active ?? 'none'} | focus ${focus} | ${items}`;
			const render = state.render;
			switch (render.kind) {
				case 'idle': {
					return label;
				}
				case 'awaiting': {
					const wait = `awaiting render${render.check ? ' check' : ''} restore [${render.restore.join(',')}]`;
					return `${label} | ${wait}`;
				}
			}
		}
	}
}

export function outcomeOf(row: Row, column: Column, override: Partial<BrnQuestionnaireContext> = {}): string {
	const before = starts[row];
	const base = row === 'ready/defined' || row === 'ready/due' || row === 'ready/due+restore' ? defined : context;
	const using = { ...base, ...override };
	const step = nextBrnQuestionnaireState<string, string, string, string>(before, columns[column], using);
	const state = step.state === before ? 'same' : labelOf(step.state);
	const result = `${step.result.decision}${step.result.prevent ? ' prevent' : ''}`;
	return [state, result, JSON.stringify(step.commands)].join(' | ');
}
