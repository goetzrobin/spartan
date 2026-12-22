import type {
	BrnDatePickerTextCommand,
	BrnDatePickerTextContext,
	BrnDatePickerTextEvent,
	BrnDatePickerTextState,
} from './brn-date-picker-text-model';
import { nextBrnDatePickerText } from './brn-date-picker-text-steps';

type State = BrnDatePickerTextState;
type Event = BrnDatePickerTextEvent<string, string>;

interface Column {
	readonly event: Event;
	readonly context: Partial<BrnDatePickerTextContext<string>>;
}

export function textContext(
	overrides: Partial<BrnDatePickerTextContext<string>> = {},
): BrnDatePickerTextContext<string> {
	return {
		value: null,
		disabled: false,
		readOnly: false,
		openOnClick: false,
		closeOnSelect: false,
		outOfRange: 'refuse',
		parse: (text) => {
			if (text === '') return { kind: 'empty' };
			return text.startsWith('ju') || text === 'may' ? { kind: 'parsed', value: text } : { kind: 'invalid' };
		},
		inRange: (value) => value !== 'july',
		displayText: (value) => `display ${value}`,
		editText: (value) => `edit ${value}`,
		...overrides,
	};
}

const enter = { type: 'enter-pressed', cause: 'enter' } as const;
const blur = { type: 'input-blurred', cause: 'blur' } as const;
const mayHeld = { value: 'may' } as const;
const settle = (): void => undefined;
const picked = { type: 'date-picked', value: 'july', cause: 'pick', settle } as const;

export const BRN_DATE_PICKER_TEXT_STARTS = {
	showing: { kind: 'showing' },
	focused: { kind: 'focused' },
	editing: { kind: 'editing', text: 'june' },
	proposing: { kind: 'proposing', text: 'nope', focused: false },
	'proposing/focused': { kind: 'proposing', text: 'nope', focused: true },
	'awaiting-owner': { kind: 'awaiting-owner', text: 'nope', focused: false },
	'awaiting-owner/focused': { kind: 'awaiting-owner', text: 'nope', focused: true },
	rejected: { kind: 'rejected', text: 'nope', focused: false },
	'rejected/focused': { kind: 'rejected', text: 'nope', focused: true },
} satisfies Record<string, State>;

export const BRN_DATE_PICKER_TEXT_COLUMNS = {
	'input-focused': { event: { type: 'input-focused' }, context: {} },
	'input-focused/read-only': { event: { type: 'input-focused' }, context: { readOnly: true } },
	'input-edited': { event: { type: 'input-edited', text: 'jun' }, context: {} },
	'input-edited/disabled': { event: { type: 'input-edited', text: 'jun' }, context: { disabled: true } },
	'input-edited/read-only': { event: { type: 'input-edited', text: 'jun' }, context: { readOnly: true } },
	'input-pressed': { event: { type: 'input-pressed', cause: 'click' }, context: {} },
	'input-pressed/open-on-click': { event: { type: 'input-pressed', cause: 'click' }, context: { openOnClick: true } },
	'input-pressed/open-on-click-disabled': {
		event: { type: 'input-pressed', cause: 'click' },
		context: { openOnClick: true, disabled: true },
	},
	'input-pressed/open-on-click-read-only': {
		event: { type: 'input-pressed', cause: 'click' },
		context: { openOnClick: true, readOnly: true },
	},
	'arrow-down-pressed': { event: { type: 'arrow-down-pressed', cause: 'down' }, context: {} },
	'arrow-down-pressed/read-only': {
		event: { type: 'arrow-down-pressed', cause: 'down' },
		context: { readOnly: true },
	},
	'enter-pressed': { event: enter, context: {} },
	'enter-pressed/over-a-value': { event: enter, context: mayHeld },
	'enter-pressed/empty-over-a-value': { event: enter, context: { ...mayHeld, parse: () => ({ kind: 'empty' }) } },
	'enter-pressed/invalid': { event: enter, context: { parse: () => ({ kind: 'invalid' }) } },
	'enter-pressed/invalid-over-a-value': { event: enter, context: { ...mayHeld, parse: () => ({ kind: 'invalid' }) } },
	'enter-pressed/out-of-range': { event: enter, context: { inRange: () => false } },
	'enter-pressed/out-of-range-accepted': { event: enter, context: { inRange: () => false, outOfRange: 'accept' } },
	'enter-pressed/read-only': { event: enter, context: { readOnly: true } },
	'enter-pressed/disabled': { event: enter, context: { disabled: true } },
	'input-blurred': { event: blur, context: {} },
	'input-blurred/over-a-value': { event: blur, context: mayHeld },
	'input-blurred/empty-over-a-value': { event: blur, context: { ...mayHeld, parse: () => ({ kind: 'empty' }) } },
	'input-blurred/invalid': { event: blur, context: { parse: () => ({ kind: 'invalid' }) } },
	'input-blurred/invalid-over-a-value': { event: blur, context: { ...mayHeld, parse: () => ({ kind: 'invalid' }) } },
	'input-blurred/out-of-range': { event: blur, context: { inRange: () => false } },
	'input-blurred/out-of-range-accepted': { event: blur, context: { inRange: () => false, outOfRange: 'accept' } },
	'input-blurred/read-only': { event: blur, context: { readOnly: true } },
	'input-blurred/disabled': { event: blur, context: { disabled: true } },
	'value-changed': { event: { type: 'value-changed' }, context: mayHeld },
	'value-changed/cleared': { event: { type: 'value-changed' }, context: {} },
	'proposal-settled/taken': { event: { type: 'proposal-settled', taken: true }, context: mayHeld },
	'proposal-settled/refused': { event: { type: 'proposal-settled', taken: false }, context: mayHeld },
	'proposal-settled/refused-over-nothing': { event: { type: 'proposal-settled', taken: false }, context: {} },
	'render-passed/kept': { event: { type: 'render-passed' }, context: mayHeld },
	'render-passed/cleared': { event: { type: 'render-passed' }, context: {} },
	'clear-pressed': { event: { type: 'clear-pressed', cause: 'clear' }, context: { value: 'may' } },
	'clear-pressed/over-nothing': { event: { type: 'clear-pressed', cause: 'clear' }, context: {} },
	'clear-pressed/disabled': { event: { type: 'clear-pressed', cause: 'clear' }, context: { disabled: true } },
	'clear-pressed/read-only': {
		event: { type: 'clear-pressed', cause: 'clear' },
		context: { ...mayHeld, readOnly: true },
	},
	'date-picked': { event: picked, context: {} },
	'date-picked/none': { event: { ...picked, value: null }, context: { value: 'may' } },
	'date-picked/disabled': { event: picked, context: { disabled: true } },
	'date-picked/read-only': { event: picked, context: { readOnly: true } },
	'pick-settled/taken': { event: { type: 'pick-settled', taken: true, cause: 'pick' }, context: {} },
	'pick-settled/taken-closing': {
		event: { type: 'pick-settled', taken: true, cause: 'pick' },
		context: { closeOnSelect: true },
	},
	'pick-settled/refused': {
		event: { type: 'pick-settled', taken: false, cause: 'pick' },
		context: { closeOnSelect: true },
	},
} satisfies Record<string, Column>;

export type TextRow = keyof typeof BRN_DATE_PICKER_TEXT_STARTS;
export type TextColumn = keyof typeof BRN_DATE_PICKER_TEXT_COLUMNS;

function told(command: BrnDatePickerTextCommand<string, string>): string {
	switch (command.type) {
		case 'propose-value': {
			return `propose ${command.value ?? 'none'} by ${command.reason} for ${command.cause}`;
		}
		case 'propose-pick': {
			return `propose picked ${command.value ?? 'none'} for ${command.cause}${settles(command.settle)}`;
		}
		case 'refuse-pick': {
			return `refuse-pick${settles(command.settle)}`;
		}
		case 'open-popover': {
			return `open by ${command.reason} for ${command.cause}`;
		}
		case 'close-popover':
		case 'close-after-pick':
		case 'prevent-default': {
			return `${command.type} for ${command.cause}`;
		}
		case 'await-owner':
		case 'focus-input': {
			return command.type;
		}
	}
}

function settles(answer: (taken: boolean) => void): string {
	return answer === settle ? ' to the calendar' : ' to nobody';
}

export function textRowOf(state: State): string {
	switch (state.kind) {
		case 'showing':
		case 'focused': {
			return state.kind;
		}
		case 'editing': {
			return `editing "${state.text}"`;
		}
		case 'proposing':
		case 'awaiting-owner':
		case 'rejected': {
			return `${state.kind}${state.focused ? '/focused' : ''} "${state.text}"`;
		}
	}
}

export function textOutcomeOf(row: TextRow, column: TextColumn): string {
	const { event, context }: Column = BRN_DATE_PICKER_TEXT_COLUMNS[column];
	const step = nextBrnDatePickerText(BRN_DATE_PICKER_TEXT_STARTS[row], event, textContext(context));
	return [textRowOf(step.state), step.result, step.commands.map(told).join(', ')].join(' | ').trimEnd();
}
