import type {
	BrnDatePickerRequest,
	BrnDatePickerTextCommand,
	BrnDatePickerTextContext,
	BrnDatePickerTextEvent,
	BrnDatePickerTextState,
} from './brn-date-picker-text-model';
import { nextBrnDatePickerText } from './brn-date-picker-text-steps';

type State = BrnDatePickerTextState;
type Event = BrnDatePickerTextEvent<string>;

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
const picked = { type: 'date-picked' } as const;

export const BRN_DATE_PICKER_TEXT_STARTS = {
	showing: { kind: 'showing' },
	focused: { kind: 'focused' },
	editing: { kind: 'editing', text: 'june', asked: false },
	'editing/asked': { kind: 'editing', text: 'june', asked: true },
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
	'hidden-input-focused': { event: { type: 'hidden-input-focused' }, context: {} },
	'field-disabled': { event: { type: 'field-disabled' }, context: { disabled: true } },
	'field-disabled/only-the-field': { event: { type: 'field-disabled' }, context: {} },
	'input-edited': { event: { type: 'input-edited', text: 'jun' }, context: {} },
	'input-edited/disabled': { event: { type: 'input-edited', text: 'jun' }, context: { disabled: true } },
	'input-edited/read-only': { event: { type: 'input-edited', text: 'jun' }, context: { readOnly: true } },
	'input-pressed': { event: { type: 'input-pressed' }, context: {} },
	'input-pressed/open-on-click': { event: { type: 'input-pressed' }, context: { openOnClick: true } },
	'input-pressed/open-on-click-disabled': {
		event: { type: 'input-pressed' },
		context: { openOnClick: true, disabled: true },
	},
	'input-pressed/open-on-click-read-only': {
		event: { type: 'input-pressed' },
		context: { openOnClick: true, readOnly: true },
	},
	'arrow-down-pressed': { event: { type: 'arrow-down-pressed', cause: 'down' }, context: {} },
	'arrow-down-pressed/over-a-value': { event: { type: 'arrow-down-pressed', cause: 'down' }, context: mayHeld },
	'arrow-down-pressed/invalid': {
		event: { type: 'arrow-down-pressed', cause: 'down' },
		context: { parse: () => ({ kind: 'invalid' }) },
	},
	'arrow-down-pressed/invalid-over-a-value': {
		event: { type: 'arrow-down-pressed', cause: 'down' },
		context: { ...mayHeld, parse: () => ({ kind: 'invalid' }) },
	},
	'arrow-down-pressed/empty': {
		event: { type: 'arrow-down-pressed', cause: 'down' },
		context: { parse: () => ({ kind: 'empty' }) },
	},
	'arrow-down-pressed/empty-over-a-value': {
		event: { type: 'arrow-down-pressed', cause: 'down' },
		context: { ...mayHeld, parse: () => ({ kind: 'empty' }) },
	},
	'arrow-down-pressed/out-of-range': {
		event: { type: 'arrow-down-pressed', cause: 'down' },
		context: { inRange: () => false },
	},
	'arrow-down-pressed/disabled': { event: { type: 'arrow-down-pressed', cause: 'down' }, context: { disabled: true } },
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
	'enter-pressed/empty': { event: enter, context: { parse: () => ({ kind: 'empty' }) } },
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
	'date-picked/disabled': { event: picked, context: { disabled: true } },
	'date-picked/read-only': { event: picked, context: { readOnly: true } },
	'pick-kept': { event: { type: 'pick-kept', completes: true }, context: mayHeld },
	'pick-kept/closing': { event: { type: 'pick-kept', completes: true }, context: { ...mayHeld, closeOnSelect: true } },
	'pick-kept/disabled': {
		event: { type: 'pick-kept', completes: true },
		context: { ...mayHeld, closeOnSelect: true, disabled: true },
	},
	'pick-kept/read-only': {
		event: { type: 'pick-kept', completes: true },
		context: { ...mayHeld, closeOnSelect: true, readOnly: true },
	},
	'pick-kept/incomplete': {
		event: { type: 'pick-kept', completes: false },
		context: { ...mayHeld, closeOnSelect: true },
	},
	'pick-settled/taken': { event: { type: 'pick-settled', taken: true, completes: true }, context: {} },
	'pick-settled/taken-closing': {
		event: { type: 'pick-settled', taken: true, completes: true },
		context: { closeOnSelect: true },
	},
	'pick-settled/taken-incomplete': {
		event: { type: 'pick-settled', taken: true, completes: false },
		context: { closeOnSelect: true },
	},
	'pick-settled/refused': {
		event: { type: 'pick-settled', taken: false, completes: true },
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
		case 'prevent-default': {
			return `${command.type} for ${command.cause}`;
		}
		case 'await-owner':
		case 'focus-control': {
			return command.type;
		}
	}
}

function asked(request: BrnDatePickerRequest): string {
	switch (request.kind) {
		case 'none': {
			return '';
		}
		case 'open': {
			return `open by ${request.reason}`;
		}
		case 'close':
		case 'propose-pick':
		case 'close-after-pick': {
			return request.kind;
		}
	}
}

export function textRowOf(state: State): string {
	switch (state.kind) {
		case 'showing':
		case 'focused': {
			return state.kind;
		}
		case 'editing': {
			return `editing${state.asked ? '/asked' : ''} "${state.text}"`;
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
	const commands = step.commands.map(told).join(', ');
	const request = asked(step.result.request);
	const shown = [textRowOf(step.state), step.result.decision, commands].join(' | ').trimEnd();
	return request === '' ? shown : `${shown} | ${request}`;
}
