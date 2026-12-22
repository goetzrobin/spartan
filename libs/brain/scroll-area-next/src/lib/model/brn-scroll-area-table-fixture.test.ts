import { brnMs, brnPx } from '@spartan-ng/brain/core';
import type {
	BrnScrollAreaCapture,
	BrnScrollAreaContext,
	BrnScrollAreaCornerSizing,
	BrnScrollAreaEvent,
	BrnScrollAreaLive,
	BrnScrollAreaOverflow,
	BrnScrollAreaScrollSource,
	BrnScrollAreaState,
	BrnScrollAreaThumbPlacement,
} from './brn-scroll-area-model';
import { brnInitialScrollAreaState } from './brn-scroll-area-model';
import type {
	BrnScrollAreaAxisProbe,
	BrnScrollAreaMeasurement,
	BrnScrollAreaPointer,
	BrnScrollAreaReading,
	BrnScrollAreaViewportProbe,
} from './brn-scroll-area-probe';
import { nextBrnScrollAreaState } from './brn-scroll-area-steps';

type Part = string;
type Source = string;
export type TestState = BrnScrollAreaState<Part>;
export type TestLive = BrnScrollAreaLive<Part>;
export type TestEvent = BrnScrollAreaEvent<Part, Source>;

export const context: BrnScrollAreaContext = {
	scrollTimeout: brnMs(500),
	scrollEndDelay: brnMs(100),
	animationsDelay: brnMs(0),
	minThumbSize: brnPx(16),
};

const AXIS: BrnScrollAreaAxisProbe = {
	track: { size: brnPx(200), thickness: brnPx(10), padding: brnPx(0), start: brnPx(0) },
	thumb: { size: brnPx(40), margin: brnPx(0) },
};

export function viewport(overrides: Partial<Record<keyof BrnScrollAreaViewportProbe, number>> = {}) {
	const values = {
		clientHeight: 200,
		scrollHeight: 1000,
		clientWidth: 200,
		scrollWidth: 1000,
		scrollTop: 0,
		scrollLeft: 0,
	};
	const merged = { ...values, ...overrides };
	return {
		clientHeight: brnPx(merged.clientHeight),
		scrollHeight: brnPx(merged.scrollHeight),
		clientWidth: brnPx(merged.clientWidth),
		scrollWidth: brnPx(merged.scrollWidth),
		scrollTop: brnPx(merged.scrollTop),
		scrollLeft: brnPx(merged.scrollLeft),
		snapType: 'y mandatory',
	} satisfies BrnScrollAreaViewportProbe;
}

export function measurement(
	probe: BrnScrollAreaViewportProbe | null = viewport(),
	axis: BrnScrollAreaAxisProbe | null = AXIS,
): BrnScrollAreaMeasurement {
	return { viewport: probe, direction: 'ltr', axes: { horizontal: axis, vertical: axis } };
}

export function rendered(measured: BrnScrollAreaMeasurement): BrnScrollAreaReading {
	return { kind: 'rendered', ...measured };
}

export function pointer(overrides: Partial<BrnScrollAreaPointer> = {}): BrnScrollAreaPointer {
	return { pointerId: 1, button: 0, buttons: 1, clientX: brnPx(100), clientY: brnPx(160), ...overrides };
}

export function run(state: TestState, events: readonly TestEvent[]): TestState {
	return events.reduce((current, event) => nextBrnScrollAreaState(current, event, context).state, state);
}

const attached = run(brnInitialScrollAreaState<Part>(), [
	{ type: 'part-attached', name: 'viewport', part: 'v' },
	{ type: 'part-attached', name: 'corner', part: 'c' },
	{ type: 'scrollbar-attached', orientation: 'vertical', part: 'sy', keepMounted: false },
	{ type: 'scrollbar-attached', orientation: 'horizontal', part: 'sx', keepMounted: false },
	{ type: 'thumb-attached', orientation: 'vertical', part: 'ty', scrollbar: 'sy' },
	{ type: 'thumb-attached', orientation: 'horizontal', part: 'tx', scrollbar: 'sx' },
]);

const measured = run(attached, [{ type: 'measured', reading: rendered(measurement()) }]);

function live(state: TestState): TestLive {
	if (state.kind === 'destroyed') throw new Error('the fixture needs a live state');
	return state;
}

export const starts = {
	'idle-overflow-placed': attached,
	'idle/measured': measured,
	'idle/measured#corner%overscroll': run(measured, [
		{ type: 'measured', reading: rendered(measurement(viewport({ scrollTop: -50 }))) },
	]),
	'idle/measured+user@pending': {
		...live(measured),
		source: { kind: 'user' },
		scrollEnd: { kind: 'pending', wait: { kind: 'scroll-end', timer: 2 } },
		timers: 2,
	},
	'idle/measured^touch': { ...live(measured), source: { kind: 'touch' } },
	'idle/measured+user^touch': { ...live(measured), source: { kind: 'touch-user' } },
	'dragging/measured~snap*scrolling': {
		...live(measured),
		kind: 'dragging',
		pointerId: 1,
		orientation: 'vertical',
		startPointer: brnPx(0),
		startScroll: { kind: 'reported', scroll: brnPx(100) },
		capture: { kind: 'requested' },
		snap: { kind: 'suspended', saved: 'y mandatory' },
		activity: {
			horizontal: { kind: 'still' },
			vertical: { kind: 'scrolling', wait: { kind: 'scrolling', orientation: 'vertical', timer: 3 } },
		},
		timers: 3,
	},
	'dragging/measured~snap?awaiting': {
		...live(measured),
		kind: 'dragging',
		pointerId: 1,
		orientation: 'vertical',
		startPointer: brnPx(160),
		startScroll: { kind: 'awaiting-report' },
		capture: { kind: 'requested' },
		snap: { kind: 'suspended', saved: 'y mandatory' },
	},
	'dragging/measured~snap!held': {
		...live(measured),
		kind: 'dragging',
		pointerId: 1,
		orientation: 'vertical',
		startPointer: brnPx(0),
		startScroll: { kind: 'reported', scroll: brnPx(100) },
		capture: { kind: 'held' },
		snap: { kind: 'suspended', saved: 'y mandatory' },
	},
	'dragging/measured~snap!lost': {
		...live(measured),
		kind: 'dragging',
		pointerId: 1,
		orientation: 'vertical',
		startPointer: brnPx(0),
		startScroll: { kind: 'reported', scroll: brnPx(100) },
		capture: { kind: 'lost' },
		snap: { kind: 'suspended', saved: 'y mandatory' },
	},
	'dragging/measured^touch!none': {
		...live(measured),
		kind: 'dragging',
		source: { kind: 'touch' },
		pointerId: 1,
		orientation: 'vertical',
		startPointer: brnPx(0),
		startScroll: { kind: 'reported', scroll: brnPx(100) },
		capture: { kind: 'not-requested' },
		snap: { kind: 'kept' },
	},
	destroyed: { kind: 'destroyed' },
} satisfies Record<string, TestState>;

export type Row = keyof typeof starts;

export const columns = {
	'part-attached/viewport': { type: 'part-attached', name: 'viewport', part: 'w' },
	'part-attached/corner': { type: 'part-attached', name: 'corner', part: 'd' },
	'part-detached/viewport': { type: 'part-detached', name: 'viewport', part: 'v' },
	'part-detached/other': { type: 'part-detached', name: 'corner', part: 'x' },
	'scrollbar-attached': { type: 'scrollbar-attached', orientation: 'vertical', part: 'sy', keepMounted: false },
	'scrollbar-attached/keep-mounted': {
		type: 'scrollbar-attached',
		orientation: 'horizontal',
		part: 'sx',
		keepMounted: true,
	},
	'scrollbar-changed': { type: 'scrollbar-changed', orientation: 'horizontal', part: 'sy', keepMounted: true },
	'scrollbar-changed/same': { type: 'scrollbar-changed', orientation: 'vertical', part: 'sy', keepMounted: true },
	'scrollbar-changed/unknown': { type: 'scrollbar-changed', orientation: 'vertical', part: 'zz', keepMounted: true },
	'scrollbar-detached': { type: 'scrollbar-detached', part: 'sy' },
	'scrollbar-detached/unknown': { type: 'scrollbar-detached', part: 'zz' },
	'thumb-attached': { type: 'thumb-attached', orientation: 'vertical', part: 'tz', scrollbar: 'sy' },
	'thumb-detached': { type: 'thumb-detached', part: 'ty' },
	'thumb-detached/unknown': { type: 'thumb-detached', part: 'zz' },
	measured: { type: 'measured', reading: rendered(measurement(viewport({ scrollTop: 400, scrollLeft: 400 }))) },
	'measured/empty': { type: 'measured', reading: rendered(measurement(viewport({ scrollHeight: 0 }))) },
	'measured/fits': {
		type: 'measured',
		reading: rendered(measurement(viewport({ scrollHeight: 100, scrollWidth: 100 }))),
	},
	'measured/no-viewport': { type: 'measured', reading: rendered(measurement(null)) },
	'measured/unrendered': { type: 'measured', reading: { kind: 'unrendered' } },
	scrolled: { type: 'scrolled', reading: rendered(measurement(viewport({ scrollTop: 10 }))) },
	'scrolled/no-viewport': { type: 'scrolled', reading: rendered(measurement(null)) },
	'scrolled/unrendered': { type: 'scrolled', reading: { kind: 'unrendered' } },
	'gesture-scrolled': { type: 'gesture-scrolled', position: { x: brnPx(0), y: brnPx(50) } },
	'gesture-scrolled/same': { type: 'gesture-scrolled', position: { x: brnPx(0), y: brnPx(0) } },
	'viewport-mounted': { type: 'viewport-mounted', viewport: 'v' },
	'viewport-mounted/replaced-viewport': { type: 'viewport-mounted', viewport: 'w' },
	'hover-probed': { type: 'hover-probed', viewport: 'v', hovering: true },
	'hover-probed/not-hovered': { type: 'hover-probed', viewport: 'v', hovering: false },
	'hover-probed/replaced-viewport': { type: 'hover-probed', viewport: 'w', hovering: true },
	'viewport-interacted': { type: 'viewport-interacted' },
	'pointer-moved': { type: 'pointer-moved', pointerType: 'mouse', inside: true },
	'pointer-moved/outside': { type: 'pointer-moved', pointerType: 'pen', inside: false },
	'pointer-moved/touch': { type: 'pointer-moved', pointerType: 'touch', inside: true },
	'pointer-pressed': { type: 'pointer-pressed', pointerType: 'mouse' },
	'pointer-pressed/touch': { type: 'pointer-pressed', pointerType: 'touch' },
	'pointer-left': { type: 'pointer-left' },
	'track-pressed': {
		type: 'track-pressed',
		orientation: 'vertical',
		pointer: pointer(),
		onThumb: false,
		measurement: measurement(),
	},
	'track-pressed/secondary': {
		type: 'track-pressed',
		orientation: 'vertical',
		pointer: pointer({ button: 2 }),
		onThumb: false,
		measurement: measurement(),
	},
	'track-pressed/on-thumb': {
		type: 'track-pressed',
		orientation: 'vertical',
		pointer: pointer(),
		onThumb: true,
		measurement: measurement(),
	},
	'track-pressed/no-thumb': {
		type: 'track-pressed',
		orientation: 'vertical',
		pointer: pointer(),
		onThumb: false,
		measurement: measurement(viewport(), { ...AXIS, thumb: null }),
	},
	'track-pressed/full-track': {
		type: 'track-pressed',
		orientation: 'vertical',
		pointer: pointer(),
		onThumb: false,
		measurement: measurement(viewport(), { ...AXIS, thumb: { size: brnPx(200), margin: brnPx(0) } }),
	},
	'thumb-pressed': {
		type: 'thumb-pressed',
		orientation: 'horizontal',
		pointer: pointer({ pointerId: 2 }),
		measurement: measurement(),
	},
	'thumb-pressed/secondary': {
		type: 'thumb-pressed',
		orientation: 'horizontal',
		pointer: pointer({ button: 1 }),
		measurement: measurement(),
	},
	'thumb-moved': { type: 'thumb-moved', pointer: pointer(), source: 'move' },
	'thumb-moved/released': { type: 'thumb-moved', pointer: pointer({ buttons: 0 }), source: 'move' },
	'thumb-moved/other-pointer': { type: 'thumb-moved', pointer: pointer({ pointerId: 2 }), source: 'move' },
	'drag-measured': { type: 'drag-measured', pointer: pointer(), measurement: measurement(), source: 'move' },
	'drag-measured/other-pointer': {
		type: 'drag-measured',
		pointer: pointer({ pointerId: 2 }),
		measurement: measurement(),
		source: 'move',
	},
	'drag-measured/no-viewport': {
		type: 'drag-measured',
		pointer: pointer(),
		measurement: measurement(null),
		source: 'move',
	},
	'capture-gained': { type: 'capture-gained', thumb: 'ty', pointerId: 1 },
	'capture-gained/other-pointer': { type: 'capture-gained', thumb: 'ty', pointerId: 2 },
	'capture-gained/other-thumb': { type: 'capture-gained', thumb: 'tx', pointerId: 1 },
	'capture-lost': { type: 'capture-lost', thumb: 'ty', pointerId: 1 },
	'capture-lost/other-pointer': { type: 'capture-lost', thumb: 'ty', pointerId: 2 },
	'capture-lost/other-thumb': { type: 'capture-lost', thumb: 'tx', pointerId: 1 },
	'capture-read/held': { type: 'capture-read', thumb: 'ty', pointerId: 1, held: true },
	'capture-read/not-held': { type: 'capture-read', thumb: 'ty', pointerId: 1, held: false },
	'capture-read/other-pointer': { type: 'capture-read', thumb: 'ty', pointerId: 2, held: false },
	'capture-read/other-thumb': { type: 'capture-read', thumb: 'tx', pointerId: 1, held: false },
	'pointer-released': { type: 'pointer-released', pointerId: 1 },
	'pointer-released/other': { type: 'pointer-released', pointerId: 2 },
	'pointer-cancelled': { type: 'pointer-cancelled', pointerId: 1 },
	'pointer-cancelled/other': { type: 'pointer-cancelled', pointerId: 2 },
	'scrollbar-wheeled': {
		type: 'scrollbar-wheeled',
		orientation: 'vertical',
		delta: brnPx(50),
		ctrlKey: false,
		measurement: measurement(),
		source: 'wheel',
	},
	'scrollbar-wheeled/edge': {
		type: 'scrollbar-wheeled',
		orientation: 'vertical',
		delta: brnPx(-50),
		ctrlKey: false,
		measurement: measurement(),
		source: 'wheel',
	},
	'scrollbar-wheeled/zoom': {
		type: 'scrollbar-wheeled',
		orientation: 'vertical',
		delta: brnPx(50),
		ctrlKey: true,
		measurement: measurement(),
		source: 'wheel',
	},
	'scrollbar-wheeled/zero': {
		type: 'scrollbar-wheeled',
		orientation: 'vertical',
		delta: brnPx(0),
		ctrlKey: false,
		measurement: measurement(),
		source: 'wheel',
	},
	'scrollbar-mouse-pressed': { type: 'scrollbar-mouse-pressed', source: 'mousedown' },
	'wait-ended/scrolling': { type: 'wait-ended', wait: { kind: 'scrolling', orientation: 'vertical', timer: 3 } },
	'wait-ended/scroll-end': { type: 'wait-ended', wait: { kind: 'scroll-end', timer: 2 } },
	'wait-ended/animations-delay': { type: 'wait-ended', wait: { kind: 'animations-delay', viewport: 'v' } },
	'wait-ended/animations': { type: 'wait-ended', wait: { kind: 'animations', viewport: 'v' } },
	'wait-ended/animations-stale': { type: 'wait-ended', wait: { kind: 'animations', viewport: 'w' } },
	'wait-ended/stale': { type: 'wait-ended', wait: { kind: 'scrolling', orientation: 'vertical', timer: 99 } },
	destroyed: { type: 'destroyed' },
} satisfies Record<string, TestEvent>;

export type ColumnName = keyof typeof columns;

export const SOURCE_MARKERS = {
	programmatic: '',
	user: '+user',
	touch: '^touch',
	'touch-user': '+user^touch',
} as const satisfies Record<BrnScrollAreaScrollSource['kind'], string>;

export const CAPTURE_MARKERS = {
	'not-requested': '!none',
	requested: '',
	held: '!held',
	lost: '!lost',
} as const satisfies Record<BrnScrollAreaCapture['kind'], string>;

export const OVERFLOW_MARKERS = {
	set: '',
	unset: '-overflow',
} as const satisfies Record<BrnScrollAreaOverflow['kind'], string>;

export const PLACEMENT_MARKERS = {
	placed: '',
	unplaced: '-placed',
} as const satisfies Record<BrnScrollAreaThumbPlacement['kind'], string>;

export const CORNER_MARKERS = {
	unsized: '',
	sized: '#corner',
} as const satisfies Record<BrnScrollAreaCornerSizing['kind'], string>;

export const OVERSCROLL_MARKER = '%overscroll';

function placementOf(state: TestLive): string {
	const { horizontal, vertical } = state.placements;
	if (horizontal.kind === 'unplaced' || vertical.kind === 'unplaced') return PLACEMENT_MARKERS.unplaced;
	const overscrolled = horizontal.shrunk !== null || vertical.shrunk !== null;
	return `${PLACEMENT_MARKERS.placed}${overscrolled ? OVERSCROLL_MARKER : ''}`;
}

export function rowOf(state: TestState): string {
	if (state.kind === 'destroyed') return 'destroyed';
	const layout = state.layout === 'measured' ? '/measured' : '';
	const overflow = OVERFLOW_MARKERS[state.overflow.kind];
	const corner = CORNER_MARKERS[state.corner.kind];
	const source = SOURCE_MARKERS[state.source.kind];
	const snap = state.kind === 'dragging' && state.snap.kind === 'suspended' ? '~snap' : '';
	const scrolling =
		state.activity.horizontal.kind === 'scrolling' || state.activity.vertical.kind === 'scrolling' ? '*scrolling' : '';
	const pending = state.scrollEnd.kind === 'pending' ? '@pending' : '';
	const awaiting = state.kind === 'dragging' && state.startScroll.kind === 'awaiting-report' ? '?awaiting' : '';
	const capture = state.kind === 'dragging' ? CAPTURE_MARKERS[state.capture.kind] : '';
	return `${state.kind}${layout}${overflow}${corner}${placementOf(state)}${source}${snap}${scrolling}${pending}${awaiting}${capture}`;
}

function changes(before: TestState, after: TestState): Record<string, unknown> {
	const old: Record<string, unknown> = { ...before };
	return Object.fromEntries(
		Object.entries(after).filter(([key, value]) => JSON.stringify(old[key]) !== JSON.stringify(value)),
	);
}

export function outcomeOf(row: Row, column: ColumnName): string {
	const before: TestState = starts[row];
	const step = nextBrnScrollAreaState<Part, Source>(before, columns[column], context);
	return [rowOf(step.state), JSON.stringify(changes(before, step.state)), JSON.stringify(step.commands)].join(' | ');
}
