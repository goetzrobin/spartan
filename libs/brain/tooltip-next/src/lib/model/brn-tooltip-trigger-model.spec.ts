import {
	brnTooltipTriggerCovered,
	brnTooltipTriggerKeepsFocus,
	brnTooltipTriggerLeftTo,
	brnTooltipTriggerOverflowing,
	brnTooltipTriggerText,
} from './brn-tooltip-trigger-derived';
import {
	type BrnTooltipTriggerCommand,
	type BrnTooltipTriggerContext,
	type BrnTooltipTriggerEvent,
	type BrnTooltipTriggerFocus,
	type BrnTooltipTriggerOverflow,
	type BrnTooltipTriggerPointer,
	type BrnTooltipTriggerState,
	type BrnTooltipTriggerText,
	brnTooltipTriggerIdle,
	nextBrnTooltipTriggerState,
} from './brn-tooltip-trigger-model';

type Target = 'button' | 'gone';
type Pointer = 'move';

const plain: BrnTooltipTriggerContext = {
	disabled: false,
	showOnOverflow: false,
	textContent: false,
	active: true,
	openedByHover: true,
	tooltipOpen: true,
};
const disabled: BrnTooltipTriggerContext = { ...plain, disabled: true };
const onOverflow: BrnTooltipTriggerContext = { ...plain, showOnOverflow: true };
const fromText: BrnTooltipTriggerContext = { ...plain, textContent: true };
const inactive: BrnTooltipTriggerContext = { ...plain, active: false };
const openedOtherwise: BrnTooltipTriggerContext = { ...plain, openedByHover: false };
const tooltipClosed: BrnTooltipTriggerContext = { ...plain, active: false, openedByHover: false, tooltipOpen: false };

type EventType = BrnTooltipTriggerEvent<Target, Pointer>['type'];
type Column =
	| Exclude<EventType, 'pointer-over' | 'focused' | 'blurred' | 'text-read' | 'overflow-measured'>
	| 'pointer-over/covered'
	| 'pointer-over/uncovered'
	| 'focused/visible'
	| 'focused/handed-back'
	| 'blurred'
	| 'blurred/still-active'
	| 'overflow-measured/overflowing'
	| 'text-read/some'
	| 'text-read/blank'
	| 'overflow-measured/fits';

const sent: { readonly [C in Column]: BrnTooltipTriggerEvent<Target, Pointer> } = {
	'pointer-over/covered': { type: 'pointer-over', covered: true },
	'pointer-over/uncovered': { type: 'pointer-over', covered: false },
	'pointer-entered': { type: 'pointer-entered', pointer: 'move' },
	'pointer-left': { type: 'pointer-left', pointer: 'move' },
	'pointer-moved': { type: 'pointer-moved', pointer: 'move' },
	'focused/visible': { type: 'focused', visible: true, handedBack: false },
	'focused/handed-back': { type: 'focused', visible: true, handedBack: true },
	blurred: { type: 'blurred', to: 'button', stillActive: false },
	'blurred/still-active': { type: 'blurred', to: null, stillActive: true },
	'trigger-enabled': { type: 'trigger-enabled' },
	'tooltip-enabled': { type: 'tooltip-enabled' },
	'tooltip-closed': { type: 'tooltip-closed' },
	'show-requested': { type: 'show-requested' },
	'text-read/some': { type: 'text-read', text: '  Save  ', via: 'hover' },
	'text-read/blank': { type: 'text-read', text: ' ', via: 'hover' },
	'overflow-measured/overflowing': { type: 'overflow-measured', overflowing: true, via: 'hover' },
	'overflow-measured/fits': { type: 'overflow-measured', overflowing: false, via: 'hover' },
};

const columns = Object.keys(sent) as Column[];
const idle = brnTooltipTriggerIdle<Target>();

type State = BrnTooltipTriggerState<Target>;
type Command = BrnTooltipTriggerCommand<Target, Pointer>;

const AWAY: BrnTooltipTriggerPointer = { kind: 'away' };
const ARRIVING_COVERED: BrnTooltipTriggerPointer = { kind: 'arriving-covered' };
const OVER: BrnTooltipTriggerPointer = { kind: 'over' };
const COVERED: BrnTooltipTriggerPointer = { kind: 'covered' };
const BLURRED_TO_BUTTON: BrnTooltipTriggerFocus<Target> = { kind: 'blurred', to: 'button' };
const WINDOW_BLURRED: BrnTooltipTriggerFocus<Target> = { kind: 'window-blurred' };
const FOCUSED_SHOWS: BrnTooltipTriggerFocus<Target> = { kind: 'focused', shows: true };
const FOCUSED_HIDDEN: BrnTooltipTriggerFocus<Target> = { kind: 'focused', shows: false };
const OVERFLOWING: BrnTooltipTriggerOverflow = { kind: 'measured', overflowing: true };
const FITS: BrnTooltipTriggerOverflow = { kind: 'measured', overflowing: false };
const READ_SAVE: BrnTooltipTriggerText = { kind: 'read', text: 'Save' };
const READ_BLANK: BrnTooltipTriggerText = { kind: 'read', text: '' };

const AIM: Command = { type: 'aim', pointer: 'move' };
const LEAVE: Command = { type: 'leave', pointer: 'move' };
const HOVER_MOVE: Command = { type: 'hover-move', pointer: 'move' };
const WITHDRAW: Command = { type: 'withdraw-hover' };
const CANCEL: Command = { type: 'cancel-pending' };
const SHOW_HOVER: Command = { type: 'show', via: 'hover' };
const SHOW_FOCUS: Command = { type: 'show', via: 'focus' };
const SHOW_PROGRAM: Command = { type: 'show', via: 'program' };
const READ_HOVER: Command = { type: 'read-text', via: 'hover' };
const READ_FOCUS: Command = { type: 'read-text', via: 'focus' };
const READ_PROGRAM: Command = { type: 'read-text', via: 'program' };
const MEASURE_HOVER: Command = { type: 'measure-overflow', via: 'hover' };
const MEASURE_FOCUS: Command = { type: 'measure-overflow', via: 'focus' };
const MEASURE_PROGRAM: Command = { type: 'measure-overflow', via: 'program' };
const END_FOCUS_TO_BUTTON: Command = { type: 'end-focus', to: 'button' };
const END_FOCUS_TO_NONE: Command = { type: 'end-focus', to: null };

interface Expected {
	readonly change: Partial<State>;
	readonly commands: readonly Command[];
}

function to(change: Partial<State>, ...commands: Command[]): Expected {
	return { change, commands };
}

const rows = {
	idle,
	'arriving-covered': { ...idle, pointer: ARRIVING_COVERED },
	over: { ...idle, pointer: OVER },
	covered: { ...idle, pointer: COVERED },
	'blurred-to-gone': { ...idle, focus: { kind: 'blurred', to: 'gone' } },
	'window-blurred': { ...idle, focus: WINDOW_BLURRED },
	focused: { ...idle, focus: FOCUSED_SHOWS },
	'focused/hidden': { ...idle, focus: FOCUSED_HIDDEN },
	'measured/overflowing': { ...idle, overflow: OVERFLOWING },
	'read/some': { ...idle, text: READ_SAVE },
	'over-and-focused': { ...idle, pointer: OVER, focus: FOCUSED_SHOWS },
} satisfies { readonly [name: string]: State };
type Row = keyof typeof rows;
const rowNames = Object.keys(rows) as Row[];

const variants = {
	disabled,
	onOverflow,
	fromText,
	inactive,
	openedOtherwise,
	tooltipClosed,
} satisfies { readonly [name: string]: BrnTooltipTriggerContext };
type Variant = keyof typeof variants;
const variantNames = Object.keys(variants) as Variant[];

function expected(row: Row, entry: Expected) {
	return { state: { ...rows[row], ...entry.change }, commands: entry.commands };
}

const table: { readonly [R in Row]: { readonly [C in Column]: Expected } } = {
	idle: {
		'pointer-over/covered': to({ pointer: ARRIVING_COVERED }, WITHDRAW),
		'pointer-over/uncovered': to({}),
		'pointer-entered': to({ pointer: OVER }, AIM, SHOW_HOVER),
		'pointer-left': to({}, LEAVE),
		'pointer-moved': to({}, HOVER_MOVE),
		'focused/visible': to({ focus: FOCUSED_SHOWS }, SHOW_FOCUS),
		'focused/handed-back': to({ focus: FOCUSED_HIDDEN }),
		blurred: to({ focus: BLURRED_TO_BUTTON }, END_FOCUS_TO_BUTTON),
		'blurred/still-active': to({ focus: WINDOW_BLURRED }, END_FOCUS_TO_NONE),
		'trigger-enabled': to({}),
		'tooltip-enabled': to({}),
		'tooltip-closed': to({}),
		'show-requested': to({}, SHOW_PROGRAM),
		'text-read/some': to({ text: READ_SAVE }, SHOW_HOVER),
		'text-read/blank': to({ text: READ_BLANK }),
		'overflow-measured/overflowing': to({ overflow: OVERFLOWING }, SHOW_HOVER),
		'overflow-measured/fits': to({ overflow: FITS }),
	},
	'arriving-covered': {
		'pointer-over/covered': to({}),
		'pointer-over/uncovered': to({ pointer: AWAY }),
		'pointer-entered': to({ pointer: COVERED }),
		'pointer-left': to({ pointer: AWAY }, LEAVE),
		'pointer-moved': to({}),
		'focused/visible': to({ focus: FOCUSED_SHOWS }, SHOW_FOCUS),
		'focused/handed-back': to({ focus: FOCUSED_HIDDEN }),
		blurred: to({ focus: BLURRED_TO_BUTTON }, END_FOCUS_TO_BUTTON),
		'blurred/still-active': to({ focus: WINDOW_BLURRED }, END_FOCUS_TO_NONE),
		'trigger-enabled': to({}),
		'tooltip-enabled': to({}),
		'tooltip-closed': to({}),
		'show-requested': to({}, SHOW_PROGRAM),
		'text-read/some': to({ text: READ_SAVE }, SHOW_HOVER),
		'text-read/blank': to({ text: READ_BLANK }),
		'overflow-measured/overflowing': to({ overflow: OVERFLOWING }, SHOW_HOVER),
		'overflow-measured/fits': to({ overflow: FITS }),
	},
	over: {
		'pointer-over/covered': to({ pointer: COVERED }, WITHDRAW),
		'pointer-over/uncovered': to({}),
		'pointer-entered': to({}, AIM, SHOW_HOVER),
		'pointer-left': to({ pointer: AWAY }, LEAVE),
		'pointer-moved': to({}, HOVER_MOVE),
		'focused/visible': to({ focus: FOCUSED_SHOWS }, SHOW_FOCUS),
		'focused/handed-back': to({ focus: FOCUSED_HIDDEN }),
		blurred: to({ focus: BLURRED_TO_BUTTON }, END_FOCUS_TO_BUTTON),
		'blurred/still-active': to({ focus: WINDOW_BLURRED }, END_FOCUS_TO_NONE),
		'trigger-enabled': to({}, SHOW_HOVER),
		'tooltip-enabled': to({}, SHOW_HOVER),
		'tooltip-closed': to({}),
		'show-requested': to({}, SHOW_PROGRAM),
		'text-read/some': to({ text: READ_SAVE }, SHOW_HOVER),
		'text-read/blank': to({ text: READ_BLANK }),
		'overflow-measured/overflowing': to({ overflow: OVERFLOWING }, SHOW_HOVER),
		'overflow-measured/fits': to({ overflow: FITS }),
	},
	covered: {
		'pointer-over/covered': to({}),
		'pointer-over/uncovered': to({ pointer: OVER }, SHOW_HOVER),
		'pointer-entered': to({}),
		'pointer-left': to({ pointer: AWAY }, LEAVE),
		'pointer-moved': to({}),
		'focused/visible': to({ focus: FOCUSED_SHOWS }, SHOW_FOCUS),
		'focused/handed-back': to({ focus: FOCUSED_HIDDEN }),
		blurred: to({ focus: BLURRED_TO_BUTTON }, END_FOCUS_TO_BUTTON),
		'blurred/still-active': to({ focus: WINDOW_BLURRED }, END_FOCUS_TO_NONE),
		'trigger-enabled': to({}),
		'tooltip-enabled': to({}),
		'tooltip-closed': to({}),
		'show-requested': to({}, SHOW_PROGRAM),
		'text-read/some': to({ text: READ_SAVE }, SHOW_HOVER),
		'text-read/blank': to({ text: READ_BLANK }),
		'overflow-measured/overflowing': to({ overflow: OVERFLOWING }, SHOW_HOVER),
		'overflow-measured/fits': to({ overflow: FITS }),
	},
	'blurred-to-gone': {
		'pointer-over/covered': to({ pointer: ARRIVING_COVERED }, WITHDRAW),
		'pointer-over/uncovered': to({}),
		'pointer-entered': to({ pointer: OVER }, AIM, SHOW_HOVER),
		'pointer-left': to({}, LEAVE),
		'pointer-moved': to({}, HOVER_MOVE),
		'focused/visible': to({ focus: FOCUSED_SHOWS }, SHOW_FOCUS),
		'focused/handed-back': to({ focus: FOCUSED_HIDDEN }),
		blurred: to({ focus: BLURRED_TO_BUTTON }, END_FOCUS_TO_BUTTON),
		'blurred/still-active': to({ focus: WINDOW_BLURRED }, END_FOCUS_TO_NONE),
		'trigger-enabled': to({}),
		'tooltip-enabled': to({}),
		'tooltip-closed': to({}),
		'show-requested': to({}, SHOW_PROGRAM),
		'text-read/some': to({ text: READ_SAVE }, SHOW_HOVER),
		'text-read/blank': to({ text: READ_BLANK }),
		'overflow-measured/overflowing': to({ overflow: OVERFLOWING }, SHOW_HOVER),
		'overflow-measured/fits': to({ overflow: FITS }),
	},
	'window-blurred': {
		'pointer-over/covered': to({ pointer: ARRIVING_COVERED }, WITHDRAW),
		'pointer-over/uncovered': to({}),
		'pointer-entered': to({ pointer: OVER }, AIM, SHOW_HOVER),
		'pointer-left': to({}, LEAVE),
		'pointer-moved': to({}, HOVER_MOVE),
		'focused/visible': to({ focus: FOCUSED_HIDDEN }),
		'focused/handed-back': to({ focus: FOCUSED_HIDDEN }),
		blurred: to({ focus: BLURRED_TO_BUTTON }, END_FOCUS_TO_BUTTON),
		'blurred/still-active': to({}, END_FOCUS_TO_NONE),
		'trigger-enabled': to({}),
		'tooltip-enabled': to({}),
		'tooltip-closed': to({}),
		'show-requested': to({}, SHOW_PROGRAM),
		'text-read/some': to({ text: READ_SAVE }, SHOW_HOVER),
		'text-read/blank': to({ text: READ_BLANK }),
		'overflow-measured/overflowing': to({ overflow: OVERFLOWING }, SHOW_HOVER),
		'overflow-measured/fits': to({ overflow: FITS }),
	},
	focused: {
		'pointer-over/covered': to({ pointer: ARRIVING_COVERED }, WITHDRAW),
		'pointer-over/uncovered': to({}),
		'pointer-entered': to({ pointer: OVER }, AIM, SHOW_HOVER),
		'pointer-left': to({}),
		'pointer-moved': to({}, HOVER_MOVE),
		'focused/visible': to({}, SHOW_FOCUS),
		'focused/handed-back': to({ focus: FOCUSED_HIDDEN }),
		blurred: to({ focus: BLURRED_TO_BUTTON }, END_FOCUS_TO_BUTTON),
		'blurred/still-active': to({ focus: WINDOW_BLURRED }, END_FOCUS_TO_NONE),
		'trigger-enabled': to({}, SHOW_FOCUS),
		'tooltip-enabled': to({}, SHOW_FOCUS),
		'tooltip-closed': to({ focus: FOCUSED_HIDDEN }),
		'show-requested': to({}, SHOW_PROGRAM),
		'text-read/some': to({ text: READ_SAVE }, SHOW_HOVER),
		'text-read/blank': to({ text: READ_BLANK }),
		'overflow-measured/overflowing': to({ overflow: OVERFLOWING }, SHOW_HOVER),
		'overflow-measured/fits': to({ overflow: FITS }),
	},
	'focused/hidden': {
		'pointer-over/covered': to({ pointer: ARRIVING_COVERED }, WITHDRAW),
		'pointer-over/uncovered': to({}),
		'pointer-entered': to({ pointer: OVER }, AIM, SHOW_HOVER),
		'pointer-left': to({}, LEAVE),
		'pointer-moved': to({}, HOVER_MOVE),
		'focused/visible': to({ focus: FOCUSED_SHOWS }, SHOW_FOCUS),
		'focused/handed-back': to({}),
		blurred: to({ focus: BLURRED_TO_BUTTON }, END_FOCUS_TO_BUTTON),
		'blurred/still-active': to({ focus: WINDOW_BLURRED }, END_FOCUS_TO_NONE),
		'trigger-enabled': to({}),
		'tooltip-enabled': to({}),
		'tooltip-closed': to({}),
		'show-requested': to({}, SHOW_PROGRAM),
		'text-read/some': to({ text: READ_SAVE }, SHOW_HOVER),
		'text-read/blank': to({ text: READ_BLANK }),
		'overflow-measured/overflowing': to({ overflow: OVERFLOWING }, SHOW_HOVER),
		'overflow-measured/fits': to({ overflow: FITS }),
	},
	'measured/overflowing': {
		'pointer-over/covered': to({ pointer: ARRIVING_COVERED }, WITHDRAW),
		'pointer-over/uncovered': to({}),
		'pointer-entered': to({ pointer: OVER }, AIM, SHOW_HOVER),
		'pointer-left': to({}, LEAVE),
		'pointer-moved': to({}, HOVER_MOVE),
		'focused/visible': to({ focus: FOCUSED_SHOWS }, SHOW_FOCUS),
		'focused/handed-back': to({ focus: FOCUSED_HIDDEN }),
		blurred: to({ focus: BLURRED_TO_BUTTON }, END_FOCUS_TO_BUTTON),
		'blurred/still-active': to({ focus: WINDOW_BLURRED }, END_FOCUS_TO_NONE),
		'trigger-enabled': to({}),
		'tooltip-enabled': to({}),
		'tooltip-closed': to({}),
		'show-requested': to({}, SHOW_PROGRAM),
		'text-read/some': to({ text: READ_SAVE }, SHOW_HOVER),
		'text-read/blank': to({ text: READ_BLANK }),
		'overflow-measured/overflowing': to({}, SHOW_HOVER),
		'overflow-measured/fits': to({ overflow: FITS }),
	},
	'read/some': {
		'pointer-over/covered': to({ pointer: ARRIVING_COVERED }, WITHDRAW),
		'pointer-over/uncovered': to({}),
		'pointer-entered': to({ pointer: OVER }, AIM, SHOW_HOVER),
		'pointer-left': to({}, LEAVE),
		'pointer-moved': to({}, HOVER_MOVE),
		'focused/visible': to({ focus: FOCUSED_SHOWS }, SHOW_FOCUS),
		'focused/handed-back': to({ focus: FOCUSED_HIDDEN }),
		blurred: to({ focus: BLURRED_TO_BUTTON }, END_FOCUS_TO_BUTTON),
		'blurred/still-active': to({ focus: WINDOW_BLURRED }, END_FOCUS_TO_NONE),
		'trigger-enabled': to({}),
		'tooltip-enabled': to({}),
		'tooltip-closed': to({}),
		'show-requested': to({}, SHOW_PROGRAM),
		'text-read/some': to({}, SHOW_HOVER),
		'text-read/blank': to({ text: READ_BLANK }),
		'overflow-measured/overflowing': to({ overflow: OVERFLOWING }, SHOW_HOVER),
		'overflow-measured/fits': to({ overflow: FITS }),
	},
	'over-and-focused': {
		'pointer-over/covered': to({ pointer: COVERED }, WITHDRAW),
		'pointer-over/uncovered': to({}),
		'pointer-entered': to({}, AIM, SHOW_HOVER),
		'pointer-left': to({ pointer: AWAY }),
		'pointer-moved': to({}, HOVER_MOVE),
		'focused/visible': to({}, SHOW_FOCUS),
		'focused/handed-back': to({ focus: FOCUSED_HIDDEN }),
		blurred: to({ focus: BLURRED_TO_BUTTON }, END_FOCUS_TO_BUTTON),
		'blurred/still-active': to({ focus: WINDOW_BLURRED }, END_FOCUS_TO_NONE),
		'trigger-enabled': to({}, SHOW_FOCUS),
		'tooltip-enabled': to({}, SHOW_FOCUS),
		'tooltip-closed': to({ focus: FOCUSED_HIDDEN }),
		'show-requested': to({}, SHOW_PROGRAM),
		'text-read/some': to({ text: READ_SAVE }, SHOW_HOVER),
		'text-read/blank': to({ text: READ_BLANK }),
		'overflow-measured/overflowing': to({ overflow: OVERFLOWING }, SHOW_HOVER),
		'overflow-measured/fits': to({ overflow: FITS }),
	},
};

const differs: { readonly [V in Variant]: { readonly [R in Row]: { readonly [C in Column]?: Expected } } } = {
	disabled: {
		idle: {
			'pointer-entered': to({ pointer: OVER }),
			'pointer-left': to({}),
			'pointer-moved': to({}),
			'focused/visible': to({ focus: FOCUSED_SHOWS }),
			blurred: to({ focus: BLURRED_TO_BUTTON }),
			'blurred/still-active': to({ focus: WINDOW_BLURRED }),
		},
		'arriving-covered': {
			'pointer-left': to({ pointer: AWAY }),
			'focused/visible': to({ focus: FOCUSED_SHOWS }),
			blurred: to({ focus: BLURRED_TO_BUTTON }),
			'blurred/still-active': to({ focus: WINDOW_BLURRED }),
		},
		over: {
			'pointer-entered': to({}),
			'pointer-left': to({ pointer: AWAY }),
			'pointer-moved': to({}),
			'focused/visible': to({ focus: FOCUSED_SHOWS }),
			blurred: to({ focus: BLURRED_TO_BUTTON }),
			'blurred/still-active': to({ focus: WINDOW_BLURRED }),
			'trigger-enabled': to({}),
			'tooltip-enabled': to({}),
		},
		covered: {
			'pointer-over/uncovered': to({ pointer: OVER }),
			'pointer-left': to({ pointer: AWAY }),
			'focused/visible': to({ focus: FOCUSED_SHOWS }),
			blurred: to({ focus: BLURRED_TO_BUTTON }),
			'blurred/still-active': to({ focus: WINDOW_BLURRED }),
		},
		'blurred-to-gone': {
			'pointer-entered': to({ pointer: OVER }),
			'pointer-left': to({}),
			'pointer-moved': to({}),
			'focused/visible': to({ focus: FOCUSED_SHOWS }),
			blurred: to({ focus: BLURRED_TO_BUTTON }),
			'blurred/still-active': to({ focus: WINDOW_BLURRED }),
		},
		'window-blurred': {
			'pointer-entered': to({ pointer: OVER }),
			'pointer-left': to({}),
			'pointer-moved': to({}),
			blurred: to({ focus: BLURRED_TO_BUTTON }),
			'blurred/still-active': to({}),
		},
		focused: {
			'pointer-entered': to({ pointer: OVER }),
			'pointer-moved': to({}),
			'focused/visible': to({}),
			blurred: to({ focus: BLURRED_TO_BUTTON }),
			'blurred/still-active': to({ focus: WINDOW_BLURRED }),
			'trigger-enabled': to({}),
			'tooltip-enabled': to({}),
		},
		'focused/hidden': {
			'pointer-entered': to({ pointer: OVER }),
			'pointer-left': to({}),
			'pointer-moved': to({}),
			'focused/visible': to({ focus: FOCUSED_SHOWS }),
			blurred: to({ focus: BLURRED_TO_BUTTON }),
			'blurred/still-active': to({ focus: WINDOW_BLURRED }),
		},
		'measured/overflowing': {
			'pointer-entered': to({ pointer: OVER }),
			'pointer-left': to({}),
			'pointer-moved': to({}),
			'focused/visible': to({ focus: FOCUSED_SHOWS }),
			blurred: to({ focus: BLURRED_TO_BUTTON }),
			'blurred/still-active': to({ focus: WINDOW_BLURRED }),
		},
		'read/some': {
			'pointer-entered': to({ pointer: OVER }),
			'pointer-left': to({}),
			'pointer-moved': to({}),
			'focused/visible': to({ focus: FOCUSED_SHOWS }),
			blurred: to({ focus: BLURRED_TO_BUTTON }),
			'blurred/still-active': to({ focus: WINDOW_BLURRED }),
		},
		'over-and-focused': {
			'pointer-entered': to({}),
			'pointer-moved': to({}),
			'focused/visible': to({}),
			blurred: to({ focus: BLURRED_TO_BUTTON }),
			'blurred/still-active': to({ focus: WINDOW_BLURRED }),
			'trigger-enabled': to({}),
			'tooltip-enabled': to({}),
		},
	},
	onOverflow: {
		idle: {
			'pointer-entered': to({ pointer: OVER }, AIM, MEASURE_HOVER),
			'focused/visible': to({ focus: FOCUSED_SHOWS }, MEASURE_FOCUS),
			'show-requested': to({}, MEASURE_PROGRAM),
			'text-read/some': to({ text: READ_SAVE }, MEASURE_HOVER),
		},
		'arriving-covered': {
			'focused/visible': to({ focus: FOCUSED_SHOWS }, MEASURE_FOCUS),
			'show-requested': to({}, MEASURE_PROGRAM),
			'text-read/some': to({ text: READ_SAVE }, MEASURE_HOVER),
		},
		over: {
			'pointer-entered': to({}, AIM, MEASURE_HOVER),
			'focused/visible': to({ focus: FOCUSED_SHOWS }, MEASURE_FOCUS),
			'trigger-enabled': to({}, MEASURE_HOVER),
			'tooltip-enabled': to({}, MEASURE_HOVER),
			'show-requested': to({}, MEASURE_PROGRAM),
			'text-read/some': to({ text: READ_SAVE }, MEASURE_HOVER),
		},
		covered: {
			'pointer-over/uncovered': to({ pointer: OVER }, MEASURE_HOVER),
			'focused/visible': to({ focus: FOCUSED_SHOWS }, MEASURE_FOCUS),
			'show-requested': to({}, MEASURE_PROGRAM),
			'text-read/some': to({ text: READ_SAVE }, MEASURE_HOVER),
		},
		'blurred-to-gone': {
			'pointer-entered': to({ pointer: OVER }, AIM, MEASURE_HOVER),
			'focused/visible': to({ focus: FOCUSED_SHOWS }, MEASURE_FOCUS),
			'show-requested': to({}, MEASURE_PROGRAM),
			'text-read/some': to({ text: READ_SAVE }, MEASURE_HOVER),
		},
		'window-blurred': {
			'pointer-entered': to({ pointer: OVER }, AIM, MEASURE_HOVER),
			'show-requested': to({}, MEASURE_PROGRAM),
			'text-read/some': to({ text: READ_SAVE }, MEASURE_HOVER),
		},
		focused: {
			'pointer-entered': to({ pointer: OVER }, AIM, MEASURE_HOVER),
			'focused/visible': to({}, MEASURE_FOCUS),
			'trigger-enabled': to({}, MEASURE_FOCUS),
			'tooltip-enabled': to({}, MEASURE_FOCUS),
			'show-requested': to({}, MEASURE_PROGRAM),
			'text-read/some': to({ text: READ_SAVE }, MEASURE_HOVER),
		},
		'focused/hidden': {
			'pointer-entered': to({ pointer: OVER }, AIM, MEASURE_HOVER),
			'focused/visible': to({ focus: FOCUSED_SHOWS }, MEASURE_FOCUS),
			'show-requested': to({}, MEASURE_PROGRAM),
			'text-read/some': to({ text: READ_SAVE }, MEASURE_HOVER),
		},
		'measured/overflowing': {
			'pointer-entered': to({ pointer: OVER }, AIM, MEASURE_HOVER),
			'focused/visible': to({ focus: FOCUSED_SHOWS }, MEASURE_FOCUS),
			'show-requested': to({}, MEASURE_PROGRAM),
			'text-read/some': to({ text: READ_SAVE }, MEASURE_HOVER),
		},
		'read/some': {
			'pointer-entered': to({ pointer: OVER }, AIM, MEASURE_HOVER),
			'focused/visible': to({ focus: FOCUSED_SHOWS }, MEASURE_FOCUS),
			'show-requested': to({}, MEASURE_PROGRAM),
			'text-read/some': to({}, MEASURE_HOVER),
		},
		'over-and-focused': {
			'pointer-entered': to({}, AIM, MEASURE_HOVER),
			'focused/visible': to({}, MEASURE_FOCUS),
			'trigger-enabled': to({}, MEASURE_FOCUS),
			'tooltip-enabled': to({}, MEASURE_FOCUS),
			'show-requested': to({}, MEASURE_PROGRAM),
			'text-read/some': to({ text: READ_SAVE }, MEASURE_HOVER),
		},
	},
	fromText: {
		idle: {
			'pointer-entered': to({ pointer: OVER }, AIM, READ_HOVER),
			'focused/visible': to({ focus: FOCUSED_SHOWS }, READ_FOCUS),
			'show-requested': to({}, READ_PROGRAM),
		},
		'arriving-covered': {
			'focused/visible': to({ focus: FOCUSED_SHOWS }, READ_FOCUS),
			'show-requested': to({}, READ_PROGRAM),
		},
		over: {
			'pointer-entered': to({}, AIM, READ_HOVER),
			'focused/visible': to({ focus: FOCUSED_SHOWS }, READ_FOCUS),
			'trigger-enabled': to({}, READ_HOVER),
			'tooltip-enabled': to({}, READ_HOVER),
			'show-requested': to({}, READ_PROGRAM),
		},
		covered: {
			'pointer-over/uncovered': to({ pointer: OVER }, READ_HOVER),
			'focused/visible': to({ focus: FOCUSED_SHOWS }, READ_FOCUS),
			'show-requested': to({}, READ_PROGRAM),
		},
		'blurred-to-gone': {
			'pointer-entered': to({ pointer: OVER }, AIM, READ_HOVER),
			'focused/visible': to({ focus: FOCUSED_SHOWS }, READ_FOCUS),
			'show-requested': to({}, READ_PROGRAM),
		},
		'window-blurred': {
			'pointer-entered': to({ pointer: OVER }, AIM, READ_HOVER),
			'show-requested': to({}, READ_PROGRAM),
		},
		focused: {
			'pointer-entered': to({ pointer: OVER }, AIM, READ_HOVER),
			'focused/visible': to({}, READ_FOCUS),
			'trigger-enabled': to({}, READ_FOCUS),
			'tooltip-enabled': to({}, READ_FOCUS),
			'show-requested': to({}, READ_PROGRAM),
		},
		'focused/hidden': {
			'pointer-entered': to({ pointer: OVER }, AIM, READ_HOVER),
			'focused/visible': to({ focus: FOCUSED_SHOWS }, READ_FOCUS),
			'show-requested': to({}, READ_PROGRAM),
		},
		'measured/overflowing': {
			'pointer-entered': to({ pointer: OVER }, AIM, READ_HOVER),
			'focused/visible': to({ focus: FOCUSED_SHOWS }, READ_FOCUS),
			'show-requested': to({}, READ_PROGRAM),
		},
		'read/some': {
			'pointer-entered': to({ pointer: OVER }, AIM, READ_HOVER),
			'focused/visible': to({ focus: FOCUSED_SHOWS }, READ_FOCUS),
			'show-requested': to({}, READ_PROGRAM),
		},
		'over-and-focused': {
			'pointer-entered': to({}, AIM, READ_HOVER),
			'focused/visible': to({}, READ_FOCUS),
			'trigger-enabled': to({}, READ_FOCUS),
			'tooltip-enabled': to({}, READ_FOCUS),
			'show-requested': to({}, READ_PROGRAM),
		},
	},
	inactive: {
		idle: {
			'pointer-over/covered': to({ pointer: ARRIVING_COVERED }),
			blurred: to({ focus: BLURRED_TO_BUTTON }),
			'blurred/still-active': to({ focus: WINDOW_BLURRED }),
		},
		'arriving-covered': {
			blurred: to({ focus: BLURRED_TO_BUTTON }),
			'blurred/still-active': to({ focus: WINDOW_BLURRED }),
		},
		over: {
			'pointer-over/covered': to({ pointer: COVERED }),
			blurred: to({ focus: BLURRED_TO_BUTTON }),
			'blurred/still-active': to({ focus: WINDOW_BLURRED }),
		},
		covered: {
			blurred: to({ focus: BLURRED_TO_BUTTON }),
			'blurred/still-active': to({ focus: WINDOW_BLURRED }),
		},
		'blurred-to-gone': {
			'pointer-over/covered': to({ pointer: ARRIVING_COVERED }),
			blurred: to({ focus: BLURRED_TO_BUTTON }),
			'blurred/still-active': to({ focus: WINDOW_BLURRED }),
		},
		'window-blurred': {
			'pointer-over/covered': to({ pointer: ARRIVING_COVERED }),
			blurred: to({ focus: BLURRED_TO_BUTTON }),
			'blurred/still-active': to({}),
		},
		focused: {
			'pointer-over/covered': to({ pointer: ARRIVING_COVERED }),
			'pointer-left': to({}, LEAVE),
			blurred: to({ focus: BLURRED_TO_BUTTON }),
			'blurred/still-active': to({ focus: WINDOW_BLURRED }),
		},
		'focused/hidden': {
			'pointer-over/covered': to({ pointer: ARRIVING_COVERED }),
			blurred: to({ focus: BLURRED_TO_BUTTON }),
			'blurred/still-active': to({ focus: WINDOW_BLURRED }),
		},
		'measured/overflowing': {
			'pointer-over/covered': to({ pointer: ARRIVING_COVERED }),
			blurred: to({ focus: BLURRED_TO_BUTTON }),
			'blurred/still-active': to({ focus: WINDOW_BLURRED }),
		},
		'read/some': {
			'pointer-over/covered': to({ pointer: ARRIVING_COVERED }),
			blurred: to({ focus: BLURRED_TO_BUTTON }),
			'blurred/still-active': to({ focus: WINDOW_BLURRED }),
		},
		'over-and-focused': {
			'pointer-over/covered': to({ pointer: COVERED }),
			'pointer-left': to({ pointer: AWAY }, LEAVE),
			blurred: to({ focus: BLURRED_TO_BUTTON }),
			'blurred/still-active': to({ focus: WINDOW_BLURRED }),
		},
	},
	openedOtherwise: {
		idle: {
			'pointer-over/covered': to({ pointer: ARRIVING_COVERED }),
		},
		'arriving-covered': {},
		over: {
			'pointer-over/covered': to({ pointer: COVERED }),
		},
		covered: {},
		'blurred-to-gone': {
			'pointer-over/covered': to({ pointer: ARRIVING_COVERED }),
		},
		'window-blurred': {
			'pointer-over/covered': to({ pointer: ARRIVING_COVERED }),
		},
		focused: {
			'pointer-over/covered': to({ pointer: ARRIVING_COVERED }),
		},
		'focused/hidden': {
			'pointer-over/covered': to({ pointer: ARRIVING_COVERED }),
		},
		'measured/overflowing': {
			'pointer-over/covered': to({ pointer: ARRIVING_COVERED }),
		},
		'read/some': {
			'pointer-over/covered': to({ pointer: ARRIVING_COVERED }),
		},
		'over-and-focused': {
			'pointer-over/covered': to({ pointer: COVERED }),
		},
	},
	tooltipClosed: {
		idle: {
			'pointer-over/covered': to({ pointer: ARRIVING_COVERED }, CANCEL),
			blurred: to({ focus: BLURRED_TO_BUTTON }),
			'blurred/still-active': to({ focus: WINDOW_BLURRED }),
		},
		'arriving-covered': {
			blurred: to({ focus: BLURRED_TO_BUTTON }),
			'blurred/still-active': to({ focus: WINDOW_BLURRED }),
		},
		over: {
			'pointer-over/covered': to({ pointer: COVERED }, CANCEL),
			blurred: to({ focus: BLURRED_TO_BUTTON }),
			'blurred/still-active': to({ focus: WINDOW_BLURRED }),
		},
		covered: {
			blurred: to({ focus: BLURRED_TO_BUTTON }),
			'blurred/still-active': to({ focus: WINDOW_BLURRED }),
		},
		'blurred-to-gone': {
			'pointer-over/covered': to({ pointer: ARRIVING_COVERED }, CANCEL),
			blurred: to({ focus: BLURRED_TO_BUTTON }),
			'blurred/still-active': to({ focus: WINDOW_BLURRED }),
		},
		'window-blurred': {
			'pointer-over/covered': to({ pointer: ARRIVING_COVERED }, CANCEL),
			blurred: to({ focus: BLURRED_TO_BUTTON }),
			'blurred/still-active': to({}),
		},
		focused: {
			'pointer-over/covered': to({ pointer: ARRIVING_COVERED }, CANCEL),
			'pointer-left': to({}, LEAVE),
			blurred: to({ focus: BLURRED_TO_BUTTON }),
			'blurred/still-active': to({ focus: WINDOW_BLURRED }),
		},
		'focused/hidden': {
			'pointer-over/covered': to({ pointer: ARRIVING_COVERED }, CANCEL),
			blurred: to({ focus: BLURRED_TO_BUTTON }),
			'blurred/still-active': to({ focus: WINDOW_BLURRED }),
		},
		'measured/overflowing': {
			'pointer-over/covered': to({ pointer: ARRIVING_COVERED }, CANCEL),
			blurred: to({ focus: BLURRED_TO_BUTTON }),
			'blurred/still-active': to({ focus: WINDOW_BLURRED }),
		},
		'read/some': {
			'pointer-over/covered': to({ pointer: ARRIVING_COVERED }, CANCEL),
			blurred: to({ focus: BLURRED_TO_BUTTON }),
			'blurred/still-active': to({ focus: WINDOW_BLURRED }),
		},
		'over-and-focused': {
			'pointer-over/covered': to({ pointer: COVERED }, CANCEL),
			'pointer-left': to({ pointer: AWAY }, LEAVE),
			blurred: to({ focus: BLURRED_TO_BUTTON }),
			'blurred/still-active': to({ focus: WINDOW_BLURRED }),
		},
	},
};

function plainOr(variant: Variant, row: Row, column: Column): Expected {
	return differs[variant][row][column] ?? table[row][column];
}

const listed = variantNames.flatMap((variant) =>
	rowNames.flatMap((row) =>
		(Object.keys(differs[variant][row]) as Column[]).map((column) => [variant, row, column] as const),
	),
);

describe('tooltip trigger transition tables', () => {
	it('has a column for every event type', () => {
		const types = new Set(Object.values(sent).map((event) => event.type));
		expect([...types].sort()).toEqual(
			[
				'pointer-over',
				'pointer-entered',
				'pointer-left',
				'focused',
				'blurred',
				'pointer-moved',
				'trigger-enabled',
				'tooltip-enabled',
				'tooltip-closed',
				'show-requested',
				'text-read',
				'overflow-measured',
			].sort(),
		);
	});

	it('has a context variant that flips every context flag, and each variant changes some step', () => {
		const flags = Object.keys(plain) as (keyof BrnTooltipTriggerContext)[];
		expect([...flags].sort()).toEqual(
			['active', 'disabled', 'openedByHover', 'showOnOverflow', 'textContent', 'tooltipOpen'].sort(),
		);
		const flipped = new Set(
			Object.values(variants).flatMap((context) => flags.filter((flag) => context[flag] !== plain[flag])),
		);
		expect([...flipped].sort()).toEqual([...flags].sort());
		for (const variant of variantNames) {
			expect(listed.some(([listedVariant]) => listedVariant === variant)).toBe(true);
		}
	});

	it.each(rowNames.flatMap((row) => columns.map((column) => [row, column] as const)))(
		'%s × %s gives the full listed state and commands',
		(row, column) => {
			expect(nextBrnTooltipTriggerState(rows[row], sent[column], plain)).toEqual(expected(row, table[row][column]));
		},
	);

	it.each(
		variantNames.flatMap((variant) =>
			rowNames.flatMap((row) => columns.map((column) => [variant, row, column] as const)),
		),
	)('%s: %s × %s gives the plain step unless the variant lists it', (variant, row, column) => {
		expect(nextBrnTooltipTriggerState(rows[row], sent[column], variants[variant])).toEqual(
			expected(row, plainOr(variant, row, column)),
		);
	});

	it.each(listed)('%s: %s × %s is listed because it differs from the plain step', (variant, row, column) => {
		expect(expected(row, plainOr(variant, row, column))).not.toEqual(expected(row, table[row][column]));
	});
});

describe('tooltip trigger', () => {
	it('keeps the tooltip by focus only while its focus shows it, until the tooltip closes or focus leaves', () => {
		const shown = nextBrnTooltipTriggerState(idle, sent['focused/visible'], plain).state;
		expect(brnTooltipTriggerKeepsFocus(shown)).toBe(true);
		expect(brnTooltipTriggerKeepsFocus(nextBrnTooltipTriggerState(shown, sent['tooltip-closed'], plain).state)).toBe(
			false,
		);
		expect(brnTooltipTriggerKeepsFocus(nextBrnTooltipTriggerState(shown, sent.blurred, plain).state)).toBe(false);
		expect(
			brnTooltipTriggerKeepsFocus(nextBrnTooltipTriggerState(idle, sent['focused/handed-back'], plain).state),
		).toBe(false);
		expect(brnTooltipTriggerKeepsFocus(idle)).toBe(false);
	});

	it('asks for no show from pointer, focus or enabling while disabled, and still shows for code', () => {
		const over = { ...idle, pointer: OVER, focus: FOCUSED_SHOWS };
		expect(nextBrnTooltipTriggerState(idle, sent['pointer-entered'], disabled).commands).toEqual([]);
		expect(nextBrnTooltipTriggerState(idle, sent['focused/visible'], disabled).commands).toEqual([]);
		expect(nextBrnTooltipTriggerState(over, sent['trigger-enabled'], disabled).commands).toEqual([]);
		expect(nextBrnTooltipTriggerState(over, sent['tooltip-enabled'], disabled).commands).toEqual([]);
		expect(nextBrnTooltipTriggerState(idle, sent['pointer-left'], disabled).commands).toEqual([]);
		expect(nextBrnTooltipTriggerState(idle, sent.blurred, disabled).commands).toEqual([]);
		expect(nextBrnTooltipTriggerState(idle, sent['show-requested'], disabled).commands).toEqual([
			{ type: 'show', via: 'program' },
		]);
	});

	it('measures before every show while showOnOverflow is on, and shows only for an overflow', () => {
		for (const column of ['focused/visible', 'show-requested'] as const) {
			const step = nextBrnTooltipTriggerState(idle, sent[column], onOverflow);
			expect(step.commands.map((command) => command.type)).toEqual(['measure-overflow']);
		}
		const entered = nextBrnTooltipTriggerState(idle, sent['pointer-entered'], onOverflow);
		expect(entered.commands.map((command) => command.type)).toEqual(['aim', 'measure-overflow']);
		const measured = nextBrnTooltipTriggerState(
			idle,
			{ type: 'overflow-measured', overflowing: true, via: 'focus' },
			onOverflow,
		);
		expect(measured.commands).toEqual([{ type: 'show', via: 'focus' }]);
		expect(brnTooltipTriggerOverflowing(measured.state)).toBe(true);
		const fits = nextBrnTooltipTriggerState(measured.state, sent['overflow-measured/fits'], onOverflow);
		expect(fits.commands).toEqual([]);
		expect(brnTooltipTriggerOverflowing(fits.state)).toBe(false);
		expect(brnTooltipTriggerOverflowing(idle)).toBe(false);
	});

	it('remembers where focus went until the next focus, and blocks that focus after a window blur', () => {
		const left = nextBrnTooltipTriggerState(idle, sent.blurred, plain).state;
		expect(brnTooltipTriggerLeftTo(left)).toBe('button');
		const back = nextBrnTooltipTriggerState(left, sent['focused/visible'], plain).state;
		expect(brnTooltipTriggerLeftTo(back)).toBeNull();
		const windowBlur = nextBrnTooltipTriggerState(back, sent['blurred/still-active'], plain);
		expect(brnTooltipTriggerLeftTo(windowBlur.state)).toBeNull();
		expect(nextBrnTooltipTriggerState(windowBlur.state, sent['focused/visible'], plain).commands).toEqual([]);
	});

	it('counts the pointer as covered while a nested trigger holds it, before and after it entered', () => {
		expect(brnTooltipTriggerCovered({ ...idle, pointer: ARRIVING_COVERED })).toBe(true);
		expect(brnTooltipTriggerCovered({ ...idle, pointer: COVERED })).toBe(true);
		expect(brnTooltipTriggerCovered({ ...idle, pointer: OVER })).toBe(false);
		expect(brnTooltipTriggerCovered(idle)).toBe(false);
	});

	it('reads the trigger text before a show while the text is the content, and shows only when it has some', () => {
		for (const column of ['focused/visible', 'show-requested'] as const) {
			const step = nextBrnTooltipTriggerState(idle, sent[column], fromText);
			expect(step.commands.map((command) => command.type)).toEqual(['read-text']);
		}
		const entered = nextBrnTooltipTriggerState(idle, sent['pointer-entered'], fromText);
		expect(entered.commands.map((command) => command.type)).toEqual(['aim', 'read-text']);
		const read = nextBrnTooltipTriggerState(idle, sent['text-read/some'], fromText);
		expect(read.commands).toEqual([{ type: 'show', via: 'hover' }]);
		expect(brnTooltipTriggerText(read.state)).toBe('Save');
		const blank = nextBrnTooltipTriggerState(read.state, sent['text-read/blank'], fromText);
		expect(blank.commands).toEqual([]);
		expect(brnTooltipTriggerText(blank.state)).toBeUndefined();
		expect(brnTooltipTriggerText(idle)).toBeUndefined();
		const both = { ...plain, showOnOverflow: true, textContent: true };
		expect(nextBrnTooltipTriggerState(idle, sent['text-read/some'], both).commands).toEqual([
			{ type: 'measure-overflow', via: 'hover' },
		]);
	});
});

describe('tooltip trigger commands that depend on the tooltip', () => {
	const covered = sent['pointer-over/covered'];
	const shown: BrnTooltipTriggerState<Target> = { ...idle, pointer: OVER, focus: FOCUSED_SHOWS };

	it('withdraws the hover only from an active tooltip that a hover opened', () => {
		const over = { ...idle, pointer: OVER };
		const types = (context: BrnTooltipTriggerContext) =>
			nextBrnTooltipTriggerState(over, covered, context).commands.map((command) => command.type);
		expect(types(plain)).toEqual(['withdraw-hover']);
		expect(types(inactive)).toEqual([]);
		expect(types(openedOtherwise)).toEqual([]);
	});

	it('cancels a pending open only while the tooltip is not open', () => {
		const over = { ...idle, pointer: OVER };
		expect(nextBrnTooltipTriggerState(over, covered, tooltipClosed).commands).toEqual([{ type: 'cancel-pending' }]);
	});

	it('aims the cursor at an uncovered, enabled trigger the pointer enters', () => {
		expect(nextBrnTooltipTriggerState(idle, sent['pointer-entered'], tooltipClosed).commands[0]).toEqual({
			type: 'aim',
			pointer: 'move',
		});
		const covering = { ...idle, pointer: COVERED };
		expect(nextBrnTooltipTriggerState(covering, sent['pointer-entered'], plain).commands).toEqual([]);
		expect(nextBrnTooltipTriggerState(idle, sent['pointer-entered'], disabled).commands).toEqual([]);
	});

	it('leaves on pointer leave unless this trigger keeps the active tooltip open by focus', () => {
		expect(nextBrnTooltipTriggerState(shown, sent['pointer-left'], plain).commands).toEqual([]);
		expect(nextBrnTooltipTriggerState(shown, sent['pointer-left'], inactive).commands).toEqual([
			{ type: 'leave', pointer: 'move' },
		]);
	});

	it('ends a focus only for the active tooltip', () => {
		expect(nextBrnTooltipTriggerState(shown, sent.blurred, plain).commands).toEqual([
			{ type: 'end-focus', to: 'button' },
		]);
		expect(nextBrnTooltipTriggerState(shown, sent.blurred, inactive).commands).toEqual([]);
	});

	it('moves the hover with the pointer unless the trigger is covered or disabled', () => {
		const over = { ...idle, pointer: OVER };
		expect(nextBrnTooltipTriggerState(over, sent['pointer-moved'], plain).commands).toEqual([
			{ type: 'hover-move', pointer: 'move' },
		]);
		expect(nextBrnTooltipTriggerState(over, sent['pointer-moved'], disabled).commands).toEqual([]);
		const hidden = { ...idle, pointer: COVERED };
		expect(nextBrnTooltipTriggerState(hidden, sent['pointer-moved'], plain).commands).toEqual([]);
	});

	it('tries to show again when the trigger or its tooltip is enabled again', () => {
		const over = { ...idle, pointer: OVER };
		for (const column of ['trigger-enabled', 'tooltip-enabled'] as const) {
			expect(nextBrnTooltipTriggerState(over, sent[column], plain).commands).toEqual([{ type: 'show', via: 'hover' }]);
		}
	});
});
