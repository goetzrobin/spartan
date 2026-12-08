import {
	brnTooltipTriggerCovered,
	brnTooltipTriggerKeepsFocus,
	brnTooltipTriggerLeftTo,
	brnTooltipTriggerOverflowing,
	brnTooltipTriggerText,
} from './brn-tooltip-trigger-derived';
import {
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

function describeStep(state: BrnTooltipTriggerState<Target>, event: BrnTooltipTriggerEvent<Target, Pointer>): string[] {
	const step = nextBrnTooltipTriggerState(state, event, plain);
	const shows = step.commands.map((command) => ('via' in command ? `${command.type}:${command.via}` : command.type));
	const { pointer, focus, overflow, text } = step.state;
	return [`${pointer.kind}|${focus.kind}|${overflow.kind}|${text.kind}`, ...shows];
}

type PointerKind = BrnTooltipTriggerPointer['kind'];
const pointers: { readonly [K in PointerKind]: BrnTooltipTriggerPointer } = {
	away: { kind: 'away' },
	'arriving-covered': { kind: 'arriving-covered' },
	over: { kind: 'over' },
	covered: { kind: 'covered' },
};

const pointerTable: { readonly [K in PointerKind]: { readonly [C in Column]: readonly string[] } } = {
	away: {
		'pointer-over/covered': ['arriving-covered|blurred|unmeasured|unread', 'withdraw-hover'],
		'pointer-over/uncovered': ['away|blurred|unmeasured|unread'],
		'pointer-entered': ['over|blurred|unmeasured|unread', 'aim', 'show:hover'],
		'pointer-left': ['away|blurred|unmeasured|unread', 'leave'],
		'pointer-moved': ['away|blurred|unmeasured|unread', 'hover-move'],
		'focused/visible': ['away|focused|unmeasured|unread', 'show:focus'],
		'focused/handed-back': ['away|focused|unmeasured|unread'],
		blurred: ['away|blurred|unmeasured|unread', 'end-focus'],
		'blurred/still-active': ['away|window-blurred|unmeasured|unread', 'end-focus'],
		'trigger-enabled': ['away|blurred|unmeasured|unread'],
		'tooltip-enabled': ['away|blurred|unmeasured|unread'],
		'tooltip-closed': ['away|blurred|unmeasured|unread'],
		'show-requested': ['away|blurred|unmeasured|unread', 'show:program'],
		'text-read/some': ['away|blurred|unmeasured|read', 'show:hover'],
		'text-read/blank': ['away|blurred|unmeasured|read'],
		'overflow-measured/overflowing': ['away|blurred|measured|unread', 'show:hover'],
		'overflow-measured/fits': ['away|blurred|measured|unread'],
	},
	'arriving-covered': {
		'pointer-over/covered': ['arriving-covered|blurred|unmeasured|unread'],
		'pointer-over/uncovered': ['away|blurred|unmeasured|unread'],
		'pointer-entered': ['covered|blurred|unmeasured|unread'],
		'pointer-left': ['away|blurred|unmeasured|unread', 'leave'],
		'pointer-moved': ['arriving-covered|blurred|unmeasured|unread'],
		'focused/visible': ['arriving-covered|focused|unmeasured|unread', 'show:focus'],
		'focused/handed-back': ['arriving-covered|focused|unmeasured|unread'],
		blurred: ['arriving-covered|blurred|unmeasured|unread', 'end-focus'],
		'blurred/still-active': ['arriving-covered|window-blurred|unmeasured|unread', 'end-focus'],
		'trigger-enabled': ['arriving-covered|blurred|unmeasured|unread'],
		'tooltip-enabled': ['arriving-covered|blurred|unmeasured|unread'],
		'tooltip-closed': ['arriving-covered|blurred|unmeasured|unread'],
		'show-requested': ['arriving-covered|blurred|unmeasured|unread', 'show:program'],
		'text-read/some': ['arriving-covered|blurred|unmeasured|read', 'show:hover'],
		'text-read/blank': ['arriving-covered|blurred|unmeasured|read'],
		'overflow-measured/overflowing': ['arriving-covered|blurred|measured|unread', 'show:hover'],
		'overflow-measured/fits': ['arriving-covered|blurred|measured|unread'],
	},
	over: {
		'pointer-over/covered': ['covered|blurred|unmeasured|unread', 'withdraw-hover'],
		'pointer-over/uncovered': ['over|blurred|unmeasured|unread'],
		'pointer-entered': ['over|blurred|unmeasured|unread', 'aim', 'show:hover'],
		'pointer-left': ['away|blurred|unmeasured|unread', 'leave'],
		'pointer-moved': ['over|blurred|unmeasured|unread', 'hover-move'],
		'focused/visible': ['over|focused|unmeasured|unread', 'show:focus'],
		'focused/handed-back': ['over|focused|unmeasured|unread'],
		blurred: ['over|blurred|unmeasured|unread', 'end-focus'],
		'blurred/still-active': ['over|window-blurred|unmeasured|unread', 'end-focus'],
		'trigger-enabled': ['over|blurred|unmeasured|unread', 'show:hover'],
		'tooltip-enabled': ['over|blurred|unmeasured|unread', 'show:hover'],
		'tooltip-closed': ['over|blurred|unmeasured|unread'],
		'show-requested': ['over|blurred|unmeasured|unread', 'show:program'],
		'text-read/some': ['over|blurred|unmeasured|read', 'show:hover'],
		'text-read/blank': ['over|blurred|unmeasured|read'],
		'overflow-measured/overflowing': ['over|blurred|measured|unread', 'show:hover'],
		'overflow-measured/fits': ['over|blurred|measured|unread'],
	},
	covered: {
		'pointer-over/covered': ['covered|blurred|unmeasured|unread'],
		'pointer-over/uncovered': ['over|blurred|unmeasured|unread', 'show:hover'],
		'pointer-entered': ['covered|blurred|unmeasured|unread'],
		'pointer-left': ['away|blurred|unmeasured|unread', 'leave'],
		'pointer-moved': ['covered|blurred|unmeasured|unread'],
		'focused/visible': ['covered|focused|unmeasured|unread', 'show:focus'],
		'focused/handed-back': ['covered|focused|unmeasured|unread'],
		blurred: ['covered|blurred|unmeasured|unread', 'end-focus'],
		'blurred/still-active': ['covered|window-blurred|unmeasured|unread', 'end-focus'],
		'trigger-enabled': ['covered|blurred|unmeasured|unread'],
		'tooltip-enabled': ['covered|blurred|unmeasured|unread'],
		'tooltip-closed': ['covered|blurred|unmeasured|unread'],
		'show-requested': ['covered|blurred|unmeasured|unread', 'show:program'],
		'text-read/some': ['covered|blurred|unmeasured|read', 'show:hover'],
		'text-read/blank': ['covered|blurred|unmeasured|read'],
		'overflow-measured/overflowing': ['covered|blurred|measured|unread', 'show:hover'],
		'overflow-measured/fits': ['covered|blurred|measured|unread'],
	},
};

type FocusKind = BrnTooltipTriggerFocus<Target>['kind'] | 'focused/hidden';
const focuses: { readonly [K in FocusKind]: BrnTooltipTriggerFocus<Target> } = {
	blurred: { kind: 'blurred', to: 'gone' },
	'window-blurred': { kind: 'window-blurred' },
	focused: { kind: 'focused', shows: true },
	'focused/hidden': { kind: 'focused', shows: false },
};

const focusTable: { readonly [K in FocusKind]: { readonly [C in Column]: readonly string[] } } = {
	blurred: {
		'pointer-over/covered': ['arriving-covered|blurred|unmeasured|unread', 'withdraw-hover'],
		'pointer-over/uncovered': ['away|blurred|unmeasured|unread'],
		'pointer-entered': ['over|blurred|unmeasured|unread', 'aim', 'show:hover'],
		'pointer-left': ['away|blurred|unmeasured|unread', 'leave'],
		'pointer-moved': ['away|blurred|unmeasured|unread', 'hover-move'],
		'focused/visible': ['away|focused|unmeasured|unread', 'show:focus'],
		'focused/handed-back': ['away|focused|unmeasured|unread'],
		blurred: ['away|blurred|unmeasured|unread', 'end-focus'],
		'blurred/still-active': ['away|window-blurred|unmeasured|unread', 'end-focus'],
		'trigger-enabled': ['away|blurred|unmeasured|unread'],
		'tooltip-enabled': ['away|blurred|unmeasured|unread'],
		'tooltip-closed': ['away|blurred|unmeasured|unread'],
		'show-requested': ['away|blurred|unmeasured|unread', 'show:program'],
		'text-read/some': ['away|blurred|unmeasured|read', 'show:hover'],
		'text-read/blank': ['away|blurred|unmeasured|read'],
		'overflow-measured/overflowing': ['away|blurred|measured|unread', 'show:hover'],
		'overflow-measured/fits': ['away|blurred|measured|unread'],
	},
	'window-blurred': {
		'pointer-over/covered': ['arriving-covered|window-blurred|unmeasured|unread', 'withdraw-hover'],
		'pointer-over/uncovered': ['away|window-blurred|unmeasured|unread'],
		'pointer-entered': ['over|window-blurred|unmeasured|unread', 'aim', 'show:hover'],
		'pointer-left': ['away|window-blurred|unmeasured|unread', 'leave'],
		'pointer-moved': ['away|window-blurred|unmeasured|unread', 'hover-move'],
		'focused/visible': ['away|focused|unmeasured|unread'],
		'focused/handed-back': ['away|focused|unmeasured|unread'],
		blurred: ['away|blurred|unmeasured|unread', 'end-focus'],
		'blurred/still-active': ['away|window-blurred|unmeasured|unread', 'end-focus'],
		'trigger-enabled': ['away|window-blurred|unmeasured|unread'],
		'tooltip-enabled': ['away|window-blurred|unmeasured|unread'],
		'tooltip-closed': ['away|window-blurred|unmeasured|unread'],
		'show-requested': ['away|window-blurred|unmeasured|unread', 'show:program'],
		'text-read/some': ['away|window-blurred|unmeasured|read', 'show:hover'],
		'text-read/blank': ['away|window-blurred|unmeasured|read'],
		'overflow-measured/overflowing': ['away|window-blurred|measured|unread', 'show:hover'],
		'overflow-measured/fits': ['away|window-blurred|measured|unread'],
	},
	focused: {
		'pointer-over/covered': ['arriving-covered|focused|unmeasured|unread', 'withdraw-hover'],
		'pointer-over/uncovered': ['away|focused|unmeasured|unread'],
		'pointer-entered': ['over|focused|unmeasured|unread', 'aim', 'show:hover'],
		'pointer-left': ['away|focused|unmeasured|unread'],
		'pointer-moved': ['away|focused|unmeasured|unread', 'hover-move'],
		'focused/visible': ['away|focused|unmeasured|unread', 'show:focus'],
		'focused/handed-back': ['away|focused|unmeasured|unread'],
		blurred: ['away|blurred|unmeasured|unread', 'end-focus'],
		'blurred/still-active': ['away|window-blurred|unmeasured|unread', 'end-focus'],
		'trigger-enabled': ['away|focused|unmeasured|unread', 'show:focus'],
		'tooltip-enabled': ['away|focused|unmeasured|unread', 'show:focus'],
		'tooltip-closed': ['away|focused|unmeasured|unread'],
		'show-requested': ['away|focused|unmeasured|unread', 'show:program'],
		'text-read/some': ['away|focused|unmeasured|read', 'show:hover'],
		'text-read/blank': ['away|focused|unmeasured|read'],
		'overflow-measured/overflowing': ['away|focused|measured|unread', 'show:hover'],
		'overflow-measured/fits': ['away|focused|measured|unread'],
	},
	'focused/hidden': {
		'pointer-over/covered': ['arriving-covered|focused|unmeasured|unread', 'withdraw-hover'],
		'pointer-over/uncovered': ['away|focused|unmeasured|unread'],
		'pointer-entered': ['over|focused|unmeasured|unread', 'aim', 'show:hover'],
		'pointer-left': ['away|focused|unmeasured|unread', 'leave'],
		'pointer-moved': ['away|focused|unmeasured|unread', 'hover-move'],
		'focused/visible': ['away|focused|unmeasured|unread', 'show:focus'],
		'focused/handed-back': ['away|focused|unmeasured|unread'],
		blurred: ['away|blurred|unmeasured|unread', 'end-focus'],
		'blurred/still-active': ['away|window-blurred|unmeasured|unread', 'end-focus'],
		'trigger-enabled': ['away|focused|unmeasured|unread'],
		'tooltip-enabled': ['away|focused|unmeasured|unread'],
		'tooltip-closed': ['away|focused|unmeasured|unread'],
		'show-requested': ['away|focused|unmeasured|unread', 'show:program'],
		'text-read/some': ['away|focused|unmeasured|read', 'show:hover'],
		'text-read/blank': ['away|focused|unmeasured|read'],
		'overflow-measured/overflowing': ['away|focused|measured|unread', 'show:hover'],
		'overflow-measured/fits': ['away|focused|measured|unread'],
	},
};

type OverflowKind = BrnTooltipTriggerOverflow['kind'];
const overflows: { readonly [K in OverflowKind]: BrnTooltipTriggerOverflow } = {
	unmeasured: { kind: 'unmeasured' },
	measured: { kind: 'measured', overflowing: true },
};

const overflowTable: { readonly [K in OverflowKind]: { readonly [C in Column]: readonly string[] } } = {
	unmeasured: focusTable.blurred,
	measured: {
		'pointer-over/covered': ['arriving-covered|blurred|measured|unread', 'withdraw-hover'],
		'pointer-over/uncovered': ['away|blurred|measured|unread'],
		'pointer-entered': ['over|blurred|measured|unread', 'aim', 'show:hover'],
		'pointer-left': ['away|blurred|measured|unread', 'leave'],
		'pointer-moved': ['away|blurred|measured|unread', 'hover-move'],
		'focused/visible': ['away|focused|measured|unread', 'show:focus'],
		'focused/handed-back': ['away|focused|measured|unread'],
		blurred: ['away|blurred|measured|unread', 'end-focus'],
		'blurred/still-active': ['away|window-blurred|measured|unread', 'end-focus'],
		'trigger-enabled': ['away|blurred|measured|unread'],
		'tooltip-enabled': ['away|blurred|measured|unread'],
		'tooltip-closed': ['away|blurred|measured|unread'],
		'show-requested': ['away|blurred|measured|unread', 'show:program'],
		'text-read/some': ['away|blurred|measured|read', 'show:hover'],
		'text-read/blank': ['away|blurred|measured|read'],
		'overflow-measured/overflowing': ['away|blurred|measured|unread', 'show:hover'],
		'overflow-measured/fits': ['away|blurred|measured|unread'],
	},
};

type TextKind = BrnTooltipTriggerText['kind'];
const texts: { readonly [K in TextKind]: BrnTooltipTriggerText } = {
	unread: { kind: 'unread' },
	read: { kind: 'read', text: 'Save' },
};

function readRow(column: Column): readonly string[] {
	const [state = '', ...commands] = focusTable.blurred[column];
	return [state.replace(/\|unread$/, '|read'), ...commands];
}

const textTable: { readonly [K in TextKind]: (column: Column) => readonly string[] } = {
	unread: (column) => focusTable.blurred[column],
	read: readRow,
};

const overAndFocused: BrnTooltipTriggerState<Target> = {
	...idle,
	pointer: { kind: 'over' },
	focus: { kind: 'focused', shows: true },
};

const overAndFocusedRow: { readonly [C in Column]: readonly string[] } = {
	'pointer-over/covered': ['covered|focused|unmeasured|unread', 'withdraw-hover'],
	'pointer-over/uncovered': ['over|focused|unmeasured|unread'],
	'pointer-entered': ['over|focused|unmeasured|unread', 'aim', 'show:hover'],
	'pointer-left': ['away|focused|unmeasured|unread'],
	'pointer-moved': ['over|focused|unmeasured|unread', 'hover-move'],
	'focused/visible': ['over|focused|unmeasured|unread', 'show:focus'],
	'focused/handed-back': ['over|focused|unmeasured|unread'],
	blurred: ['over|blurred|unmeasured|unread', 'end-focus'],
	'blurred/still-active': ['over|window-blurred|unmeasured|unread', 'end-focus'],
	'trigger-enabled': ['over|focused|unmeasured|unread', 'show:focus'],
	'tooltip-enabled': ['over|focused|unmeasured|unread', 'show:focus'],
	'tooltip-closed': ['over|focused|unmeasured|unread'],
	'show-requested': ['over|focused|unmeasured|unread', 'show:program'],
	'text-read/some': ['over|focused|unmeasured|read', 'show:hover'],
	'text-read/blank': ['over|focused|unmeasured|read'],
	'overflow-measured/overflowing': ['over|focused|measured|unread', 'show:hover'],
	'overflow-measured/fits': ['over|focused|measured|unread'],
};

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

	it.each(columns)('pointer over with focus that shows × %s gives the listed state and commands', (column) => {
		expect(describeStep(overAndFocused, sent[column])).toEqual(overAndFocusedRow[column]);
	});

	it.each(
		(Object.keys(pointerTable) as PointerKind[]).flatMap((kind) => columns.map((column) => [kind, column] as const)),
	)('pointer %s × %s gives the listed state and commands', (kind, column) => {
		expect(describeStep({ ...idle, pointer: pointers[kind] }, sent[column])).toEqual(pointerTable[kind][column]);
	});

	it.each((Object.keys(focusTable) as FocusKind[]).flatMap((kind) => columns.map((column) => [kind, column] as const)))(
		'focus %s × %s gives the listed state and commands',
		(kind, column) => {
			expect(describeStep({ ...idle, focus: focuses[kind] }, sent[column])).toEqual(focusTable[kind][column]);
		},
	);

	it.each(
		(Object.keys(overflowTable) as OverflowKind[]).flatMap((kind) => columns.map((column) => [kind, column] as const)),
	)('overflow %s × %s gives the listed state and commands', (kind, column) => {
		expect(describeStep({ ...idle, overflow: overflows[kind] }, sent[column])).toEqual(overflowTable[kind][column]);
	});

	it.each((Object.keys(textTable) as TextKind[]).flatMap((kind) => columns.map((column) => [kind, column] as const)))(
		'text %s × %s gives the listed state and commands',
		(kind, column) => {
			expect(describeStep({ ...idle, text: texts[kind] }, sent[column])).toEqual(textTable[kind](column));
		},
	);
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
		const over = { ...idle, pointer: pointers.over, focus: focuses.focused };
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
		expect(brnTooltipTriggerCovered({ ...idle, pointer: pointers['arriving-covered'] })).toBe(true);
		expect(brnTooltipTriggerCovered({ ...idle, pointer: pointers.covered })).toBe(true);
		expect(brnTooltipTriggerCovered({ ...idle, pointer: pointers.over })).toBe(false);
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
	const shown: BrnTooltipTriggerState<Target> = { ...idle, pointer: pointers.over, focus: focuses.focused };

	it('withdraws the hover only from an active tooltip that a hover opened', () => {
		const over = { ...idle, pointer: pointers.over };
		const types = (context: BrnTooltipTriggerContext) =>
			nextBrnTooltipTriggerState(over, covered, context).commands.map((command) => command.type);
		expect(types(plain)).toEqual(['withdraw-hover']);
		expect(types(inactive)).toEqual([]);
		expect(types(openedOtherwise)).toEqual([]);
	});

	it('cancels a pending open only while the tooltip is not open', () => {
		const over = { ...idle, pointer: pointers.over };
		expect(nextBrnTooltipTriggerState(over, covered, tooltipClosed).commands).toEqual([{ type: 'cancel-pending' }]);
	});

	it('aims the cursor at an uncovered, enabled trigger the pointer enters', () => {
		expect(nextBrnTooltipTriggerState(idle, sent['pointer-entered'], tooltipClosed).commands[0]).toEqual({
			type: 'aim',
			pointer: 'move',
		});
		const covering = { ...idle, pointer: pointers.covered };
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
		const over = { ...idle, pointer: pointers.over };
		expect(nextBrnTooltipTriggerState(over, sent['pointer-moved'], plain).commands).toEqual([
			{ type: 'hover-move', pointer: 'move' },
		]);
		expect(nextBrnTooltipTriggerState(over, sent['pointer-moved'], disabled).commands).toEqual([]);
		const hidden = { ...idle, pointer: pointers.covered };
		expect(nextBrnTooltipTriggerState(hidden, sent['pointer-moved'], plain).commands).toEqual([]);
	});

	it('tries to show again when the trigger or its tooltip is enabled again', () => {
		const over = { ...idle, pointer: pointers.over };
		for (const column of ['trigger-enabled', 'tooltip-enabled'] as const) {
			expect(nextBrnTooltipTriggerState(over, sent[column], plain).commands).toEqual([{ type: 'show', via: 'hover' }]);
		}
	});
});
