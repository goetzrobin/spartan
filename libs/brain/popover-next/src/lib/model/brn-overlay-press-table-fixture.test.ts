import { brnPx } from '@spartan-ng/brain/core/pure';
import { type BrnOverlayPressEvent, nextBrnOverlayPress } from './brn-overlay-press';
import { type State, describeState, label, result } from './brn-overlay-press-table-labels.test';

export type Event = BrnOverlayPressEvent<string, string, string>;

const TOUCHING = { kind: 'started', x: brnPx(0), y: brnPx(0), path: ['t'], open: ['a'] } as const;

const WATCHED = { ...TOUCHING, kind: 'watched', sloppy: ['a'], lift: 'keeps', hold: 'short' } as const;
const IDLE = { input: 'touch', pointer: { kind: 'idle' }, seen: [], ignores: [], pages: [] } as const;
const NONE = { kind: 'none' } as const;
const LIFTED = { kind: 'lifted', sloppy: ['a'] } as const;
const DOWN = { pointer: { kind: 'down', path: ['x'], inside: [], press: 'p', on: 'content' }, seen: ['a'] } as const;
const RELEASED = { pointer: { kind: 'released', path: ['x'], within: [], on: 'content' }, seen: ['a'] } as const;

export const starts = {
	idle: { input: 'mouse', pointer: { kind: 'idle' }, seen: [], ignores: [], pages: [], touch: { kind: 'none' } },
	'idle/seen': {
		input: 'mouse',
		pointer: { kind: 'idle' },
		seen: ['a'],
		ignores: [],
		pages: [],
		touch: { kind: 'none' },
	},
	'idle/ignoring': {
		input: 'mouse',
		pointer: { kind: 'idle' },
		seen: ['a', 'b'],
		ignores: [
			{ overlay: 'a', until: 'click' },
			{ overlay: 'b', until: 'press-end' },
		],
		pages: [],
		touch: { kind: 'none' },
	},
	down: {
		input: 'mouse',
		pointer: { kind: 'down', path: ['x'], inside: [], press: 'p', on: 'content' },
		seen: ['a'],
		ignores: [],
		pages: [],
		touch: { kind: 'none' },
	},
	'down/inside': {
		input: 'mouse',
		pointer: { kind: 'down', path: ['x'], inside: ['a'], press: 'p', on: 'content' },
		seen: ['a'],
		ignores: [],
		pages: [],
		touch: { kind: 'none' },
	},
	released: {
		input: 'mouse',
		pointer: { kind: 'released', path: ['x'], within: [], on: 'content' },
		seen: ['a'],
		ignores: [],
		pages: [],
		touch: { kind: 'none' },
	},
	'released/within': {
		input: 'mouse',
		pointer: { kind: 'released', path: ['x'], within: ['a'], on: 'content' },
		seen: ['a'],
		ignores: [],
		pages: [],
		touch: { kind: 'none' },
	},
	'idle/paged': {
		input: 'mouse',
		pointer: { kind: 'idle' },
		seen: ['a'],
		ignores: [],
		pages: [
			{ overlay: 'a', present: ['m'] },
			{ overlay: 'b', present: ['m', 'n'] },
		],
		touch: { kind: 'none' },
	},
	'idle/touching': {
		input: 'mouse',
		pointer: { kind: 'idle' },
		seen: [],
		ignores: [],
		pages: [],
		touch: TOUCHING,
	},
	canceled: {
		input: 'mouse',
		pointer: { kind: 'canceled' },
		seen: [],
		ignores: [],
		pages: [],
		touch: { kind: 'none' },
	},
	'down/touching': {
		input: 'mouse',
		pointer: { kind: 'down', path: ['x'], inside: [], press: 'p', on: 'content' },
		seen: ['a'],
		ignores: [],
		pages: [],
		touch: TOUCHING,
	},
	'released/touching': {
		input: 'mouse',
		pointer: { kind: 'released', path: ['x'], within: [], on: 'content' },
		seen: ['a'],
		ignores: [],
		pages: [],
		touch: TOUCHING,
	},
	'canceled/touching': {
		input: 'mouse',
		pointer: { kind: 'canceled' },
		seen: [],
		ignores: [],
		pages: [],
		touch: TOUCHING,
	},
	'idle/watched': { ...IDLE, touch: WATCHED },
	'idle/watched-lift-closes': { ...IDLE, touch: { ...WATCHED, lift: 'closes' } },
	'idle/watched-long': { ...IDLE, touch: { ...WATCHED, hold: 'long' } },
	'idle/lifted': { ...IDLE, touch: LIFTED },
	'down/watched': { ...IDLE, ...DOWN, touch: WATCHED },
	'down/lifted': { ...IDLE, ...DOWN, touch: LIFTED },
	'released/watched': { ...IDLE, ...RELEASED, touch: WATCHED },
	'released/lifted': { ...IDLE, ...RELEASED, touch: LIFTED },
	'canceled/watched': { ...IDLE, pointer: { kind: 'canceled' }, touch: WATCHED },
	'canceled/lifted': { ...IDLE, pointer: { kind: 'canceled' }, touch: LIFTED },
	'idle/watched-long-lift-closes': { ...IDLE, touch: { ...WATCHED, hold: 'long', lift: 'closes' } },
	'down/on-scrollbar': { ...IDLE, input: 'mouse', ...DOWN, pointer: { ...DOWN.pointer, on: 'scrollbar' }, touch: NONE },
	'released/on-scrollbar': {
		...IDLE,
		input: 'mouse',
		...RELEASED,
		pointer: { ...RELEASED.pointer, on: 'scrollbar' },
		touch: NONE,
	},
} as const satisfies Record<string, State>;

export type Row = keyof typeof starts;

export const columns = {
	'pointer-down': {
		type: 'pointer-down',
		path: ['y'],
		button: 'primary',
		open: ['a', 'b'],
		inside: [],
		press: 'q',
		input: 'mouse',
		sloppy: [],
		on: 'content',
	},
	'pointer-down/inside': {
		type: 'pointer-down',
		path: ['y'],
		button: 'primary',
		open: ['a', 'b'],
		inside: ['a'],
		press: 'q',
		input: 'mouse',
		sloppy: [],
		on: 'content',
	},
	'pointer-down/other': {
		type: 'pointer-down',
		path: ['y'],
		button: 'other',
		open: ['a', 'b'],
		inside: [],
		press: 'q',
		input: 'mouse',
		sloppy: [],
		on: 'content',
	},
	'pointer-up': { type: 'pointer-up', within: [], prevented: false },
	'pointer-up/within': { type: 'pointer-up', within: ['a'], prevented: false },
	'pointer-up/prevented': { type: 'pointer-up', within: [], prevented: true },
	'pointer-cancel': { type: 'pointer-cancel', prevented: false },
	'pointer-cancel/prevented': { type: 'pointer-cancel', prevented: true },
	click: { type: 'click', outside: ['a', 'b'], from: 'pointer' },
	'click/inside': { type: 'click', outside: [], from: 'pointer' },
	'press-end-elapsed': { type: 'press-end-elapsed' },
	'overlay-registered': { type: 'overlay-registered', overlay: 'a', present: ['p'] },
	'overlay-registered/unseen': { type: 'overlay-registered', overlay: 'c', present: ['p'] },
	'touch-started': {
		type: 'touch-started',
		fingers: 1,
		x: brnPx(0),
		y: brnPx(0),
		path: ['u'],
		open: ['a', 'b'],
		sloppy: [],
	},
	'touch-started/two-fingers': {
		type: 'touch-started',
		fingers: 2,
		x: brnPx(0),
		y: brnPx(0),
		path: ['u'],
		open: ['a', 'b'],
		sloppy: [],
	},
	'touch-moved': { type: 'touch-moved', fingers: 1, x: brnPx(6), y: brnPx(0) },
	'touch-moved/far': { type: 'touch-moved', fingers: 1, x: brnPx(12), y: brnPx(0) },
	'touch-moved/two-fingers': { type: 'touch-moved', fingers: 2, x: brnPx(12), y: brnPx(0) },
	'tree-emptied': { type: 'tree-emptied' },
	'pointer-down/sloppy': {
		type: 'pointer-down',
		path: ['y'],
		button: 'primary',
		open: ['a', 'b'],
		inside: [],
		press: 'q',
		input: 'mouse',
		sloppy: ['b'],
		on: 'content',
	},
	'pointer-down/other-sloppy': {
		type: 'pointer-down',
		path: ['y'],
		button: 'other',
		open: ['a', 'b'],
		inside: [],
		press: 'q',
		input: 'mouse',
		sloppy: ['b'],
		on: 'content',
	},
	'mouse-down': { type: 'mouse-down', outside: ['a', 'b'], on: 'content' },
	'mouse-down/inside': { type: 'mouse-down', outside: [], on: 'content' },
	'touch-started/sloppy': {
		type: 'touch-started',
		fingers: 1,
		x: brnPx(0),
		y: brnPx(0),
		path: ['u'],
		open: ['a', 'b'],
		sloppy: ['b'],
	},
	'touch-ended': { type: 'touch-ended', remaining: 0 },
	'touch-ended/remaining': { type: 'touch-ended', remaining: 1 },
	'touch-hold-elapsed': { type: 'touch-hold-elapsed' },
	'pointer-down/scrollbar': {
		type: 'pointer-down',
		path: ['y'],
		button: 'primary',
		open: ['a', 'b'],
		inside: [],
		press: 'q',
		input: 'mouse',
		sloppy: ['b'],
		on: 'scrollbar',
	},
	'mouse-down/scrollbar': { type: 'mouse-down', outside: ['a', 'b'], on: 'scrollbar' },
	'click/from-nothing': { type: 'click', outside: ['a', 'b'], from: 'nothing' },
} as const satisfies Record<string, Event>;

export type Column = keyof typeof columns;

export function outcome(row: Row, column: Column): string {
	const step = nextBrnOverlayPress<string, string, string>(starts[row], columns[column]);
	return [describeState(step.state), step.commands.map(label).join(', '), result(step.result)].join(' | ');
}

export type Cells = { readonly [C in Column]: string };
