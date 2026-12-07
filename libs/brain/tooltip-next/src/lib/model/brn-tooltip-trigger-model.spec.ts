import {
	type BrnTooltipTriggerContext,
	type BrnTooltipTriggerEvent,
	type BrnTooltipTriggerFocus,
	type BrnTooltipTriggerOverflow,
	type BrnTooltipTriggerPointer,
	type BrnTooltipTriggerState,
	brnTooltipTriggerCovered,
	brnTooltipTriggerIdle,
	brnTooltipTriggerLeftTo,
	brnTooltipTriggerOverflowing,
	nextBrnTooltipTriggerState,
} from './brn-tooltip-trigger-model';

type Target = 'button' | 'gone';

const plain: BrnTooltipTriggerContext = { disabled: false, showOnOverflow: false };
const disabled: BrnTooltipTriggerContext = { disabled: true, showOnOverflow: false };
const onOverflow: BrnTooltipTriggerContext = { disabled: false, showOnOverflow: true };

type EventType = BrnTooltipTriggerEvent<Target>['type'];
type Column =
	| Exclude<EventType, 'pointer-over' | 'focused' | 'blurred' | 'overflow-measured'>
	| 'pointer-over/covered'
	| 'pointer-over/uncovered'
	| 'focused/visible'
	| 'focused/handed-back'
	| 'blurred'
	| 'blurred/still-active'
	| 'overflow-measured/overflowing'
	| 'overflow-measured/fits';

const sent: { readonly [C in Column]: BrnTooltipTriggerEvent<Target> } = {
	'pointer-over/covered': { type: 'pointer-over', covered: true },
	'pointer-over/uncovered': { type: 'pointer-over', covered: false },
	'pointer-entered': { type: 'pointer-entered' },
	'pointer-left': { type: 'pointer-left' },
	'focused/visible': { type: 'focused', visible: true, handedBack: false },
	'focused/handed-back': { type: 'focused', visible: true, handedBack: true },
	blurred: { type: 'blurred', to: 'button', stillActive: false },
	'blurred/still-active': { type: 'blurred', to: null, stillActive: true },
	enabled: { type: 'enabled' },
	'show-requested': { type: 'show-requested' },
	'overflow-measured/overflowing': { type: 'overflow-measured', overflowing: true, via: 'hover' },
	'overflow-measured/fits': { type: 'overflow-measured', overflowing: false, via: 'hover' },
};

const columns = Object.keys(sent) as Column[];
const idle = brnTooltipTriggerIdle<Target>();

function describeStep(state: BrnTooltipTriggerState<Target>, event: BrnTooltipTriggerEvent<Target>): string[] {
	const step = nextBrnTooltipTriggerState(state, event, plain);
	const shows = step.commands.map((command) => ('via' in command ? `${command.type}:${command.via}` : command.type));
	return [`${step.state.pointer.kind}|${step.state.focus.kind}|${step.state.overflow.kind}`, ...shows];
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
		'pointer-over/covered': ['arriving-covered|blurred|unmeasured', 'withdraw-hover'],
		'pointer-over/uncovered': ['away|blurred|unmeasured'],
		'pointer-entered': ['over|blurred|unmeasured', 'show:hover'],
		'pointer-left': ['away|blurred|unmeasured', 'leave'],
		'focused/visible': ['away|focused|unmeasured', 'show:focus'],
		'focused/handed-back': ['away|focused|unmeasured'],
		blurred: ['away|blurred|unmeasured', 'release-focus', 'end-focus'],
		'blurred/still-active': ['away|window-blurred|unmeasured', 'release-focus', 'end-focus'],
		enabled: ['away|blurred|unmeasured'],
		'show-requested': ['away|blurred|unmeasured', 'show:program'],
		'overflow-measured/overflowing': ['away|blurred|measured', 'show:hover'],
		'overflow-measured/fits': ['away|blurred|measured'],
	},
	'arriving-covered': {
		'pointer-over/covered': ['arriving-covered|blurred|unmeasured'],
		'pointer-over/uncovered': ['away|blurred|unmeasured'],
		'pointer-entered': ['covered|blurred|unmeasured'],
		'pointer-left': ['away|blurred|unmeasured', 'leave'],
		'focused/visible': ['arriving-covered|focused|unmeasured', 'show:focus'],
		'focused/handed-back': ['arriving-covered|focused|unmeasured'],
		blurred: ['arriving-covered|blurred|unmeasured', 'release-focus', 'end-focus'],
		'blurred/still-active': ['arriving-covered|window-blurred|unmeasured', 'release-focus', 'end-focus'],
		enabled: ['arriving-covered|blurred|unmeasured'],
		'show-requested': ['arriving-covered|blurred|unmeasured', 'show:program'],
		'overflow-measured/overflowing': ['arriving-covered|blurred|measured', 'show:hover'],
		'overflow-measured/fits': ['arriving-covered|blurred|measured'],
	},
	over: {
		'pointer-over/covered': ['covered|blurred|unmeasured', 'withdraw-hover'],
		'pointer-over/uncovered': ['over|blurred|unmeasured'],
		'pointer-entered': ['over|blurred|unmeasured', 'show:hover'],
		'pointer-left': ['away|blurred|unmeasured', 'leave'],
		'focused/visible': ['over|focused|unmeasured', 'show:focus'],
		'focused/handed-back': ['over|focused|unmeasured'],
		blurred: ['over|blurred|unmeasured', 'release-focus', 'end-focus'],
		'blurred/still-active': ['over|window-blurred|unmeasured', 'release-focus', 'end-focus'],
		enabled: ['over|blurred|unmeasured', 'show:hover'],
		'show-requested': ['over|blurred|unmeasured', 'show:program'],
		'overflow-measured/overflowing': ['over|blurred|measured', 'show:hover'],
		'overflow-measured/fits': ['over|blurred|measured'],
	},
	covered: {
		'pointer-over/covered': ['covered|blurred|unmeasured'],
		'pointer-over/uncovered': ['over|blurred|unmeasured', 'show:hover'],
		'pointer-entered': ['covered|blurred|unmeasured'],
		'pointer-left': ['away|blurred|unmeasured', 'leave'],
		'focused/visible': ['covered|focused|unmeasured', 'show:focus'],
		'focused/handed-back': ['covered|focused|unmeasured'],
		blurred: ['covered|blurred|unmeasured', 'release-focus', 'end-focus'],
		'blurred/still-active': ['covered|window-blurred|unmeasured', 'release-focus', 'end-focus'],
		enabled: ['covered|blurred|unmeasured'],
		'show-requested': ['covered|blurred|unmeasured', 'show:program'],
		'overflow-measured/overflowing': ['covered|blurred|measured', 'show:hover'],
		'overflow-measured/fits': ['covered|blurred|measured'],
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
		'pointer-over/covered': ['arriving-covered|blurred|unmeasured', 'withdraw-hover'],
		'pointer-over/uncovered': ['away|blurred|unmeasured'],
		'pointer-entered': ['over|blurred|unmeasured', 'show:hover'],
		'pointer-left': ['away|blurred|unmeasured', 'leave'],
		'focused/visible': ['away|focused|unmeasured', 'show:focus'],
		'focused/handed-back': ['away|focused|unmeasured'],
		blurred: ['away|blurred|unmeasured', 'release-focus', 'end-focus'],
		'blurred/still-active': ['away|window-blurred|unmeasured', 'release-focus', 'end-focus'],
		enabled: ['away|blurred|unmeasured'],
		'show-requested': ['away|blurred|unmeasured', 'show:program'],
		'overflow-measured/overflowing': ['away|blurred|measured', 'show:hover'],
		'overflow-measured/fits': ['away|blurred|measured'],
	},
	'window-blurred': {
		'pointer-over/covered': ['arriving-covered|window-blurred|unmeasured', 'withdraw-hover'],
		'pointer-over/uncovered': ['away|window-blurred|unmeasured'],
		'pointer-entered': ['over|window-blurred|unmeasured', 'show:hover'],
		'pointer-left': ['away|window-blurred|unmeasured', 'leave'],
		'focused/visible': ['away|focused|unmeasured'],
		'focused/handed-back': ['away|focused|unmeasured'],
		blurred: ['away|blurred|unmeasured', 'release-focus', 'end-focus'],
		'blurred/still-active': ['away|window-blurred|unmeasured', 'release-focus', 'end-focus'],
		enabled: ['away|window-blurred|unmeasured'],
		'show-requested': ['away|window-blurred|unmeasured', 'show:program'],
		'overflow-measured/overflowing': ['away|window-blurred|measured', 'show:hover'],
		'overflow-measured/fits': ['away|window-blurred|measured'],
	},
	focused: {
		'pointer-over/covered': ['arriving-covered|focused|unmeasured', 'withdraw-hover'],
		'pointer-over/uncovered': ['away|focused|unmeasured'],
		'pointer-entered': ['over|focused|unmeasured', 'show:hover'],
		'pointer-left': ['away|focused|unmeasured', 'leave'],
		'focused/visible': ['away|focused|unmeasured', 'show:focus'],
		'focused/handed-back': ['away|focused|unmeasured'],
		blurred: ['away|blurred|unmeasured', 'release-focus', 'end-focus'],
		'blurred/still-active': ['away|window-blurred|unmeasured', 'release-focus', 'end-focus'],
		enabled: ['away|focused|unmeasured', 'show:focus'],
		'show-requested': ['away|focused|unmeasured', 'show:program'],
		'overflow-measured/overflowing': ['away|focused|measured', 'show:hover'],
		'overflow-measured/fits': ['away|focused|measured'],
	},
	'focused/hidden': {
		'pointer-over/covered': ['arriving-covered|focused|unmeasured', 'withdraw-hover'],
		'pointer-over/uncovered': ['away|focused|unmeasured'],
		'pointer-entered': ['over|focused|unmeasured', 'show:hover'],
		'pointer-left': ['away|focused|unmeasured', 'leave'],
		'focused/visible': ['away|focused|unmeasured', 'show:focus'],
		'focused/handed-back': ['away|focused|unmeasured'],
		blurred: ['away|blurred|unmeasured', 'release-focus', 'end-focus'],
		'blurred/still-active': ['away|window-blurred|unmeasured', 'release-focus', 'end-focus'],
		enabled: ['away|focused|unmeasured'],
		'show-requested': ['away|focused|unmeasured', 'show:program'],
		'overflow-measured/overflowing': ['away|focused|measured', 'show:hover'],
		'overflow-measured/fits': ['away|focused|measured'],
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
		'pointer-over/covered': ['arriving-covered|blurred|measured', 'withdraw-hover'],
		'pointer-over/uncovered': ['away|blurred|measured'],
		'pointer-entered': ['over|blurred|measured', 'show:hover'],
		'pointer-left': ['away|blurred|measured', 'leave'],
		'focused/visible': ['away|focused|measured', 'show:focus'],
		'focused/handed-back': ['away|focused|measured'],
		blurred: ['away|blurred|measured', 'release-focus', 'end-focus'],
		'blurred/still-active': ['away|window-blurred|measured', 'release-focus', 'end-focus'],
		enabled: ['away|blurred|measured'],
		'show-requested': ['away|blurred|measured', 'show:program'],
		'overflow-measured/overflowing': ['away|blurred|measured', 'show:hover'],
		'overflow-measured/fits': ['away|blurred|measured'],
	},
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
				'enabled',
				'show-requested',
				'overflow-measured',
			].sort(),
		);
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
});

describe('tooltip trigger', () => {
	it('asks for no show from pointer, focus or enabling while disabled, and still shows for code', () => {
		const over = { ...idle, pointer: pointers.over, focus: focuses.focused };
		expect(nextBrnTooltipTriggerState(idle, sent['pointer-entered'], disabled).commands).toEqual([]);
		expect(nextBrnTooltipTriggerState(idle, sent['focused/visible'], disabled).commands).toEqual([]);
		expect(nextBrnTooltipTriggerState(over, sent.enabled, disabled).commands).toEqual([]);
		expect(nextBrnTooltipTriggerState(idle, sent['pointer-left'], disabled).commands).toEqual([]);
		expect(nextBrnTooltipTriggerState(idle, sent.blurred, disabled).commands).toEqual([{ type: 'release-focus' }]);
		expect(nextBrnTooltipTriggerState(idle, sent['show-requested'], disabled).commands).toEqual([
			{ type: 'show', via: 'program' },
		]);
	});

	it('measures before every show while showOnOverflow is on, and shows only for an overflow', () => {
		for (const column of ['pointer-entered', 'focused/visible', 'show-requested'] as const) {
			const step = nextBrnTooltipTriggerState(idle, sent[column], onOverflow);
			expect(step.commands.map((command) => command.type)).toEqual(['measure-overflow']);
		}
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
});
