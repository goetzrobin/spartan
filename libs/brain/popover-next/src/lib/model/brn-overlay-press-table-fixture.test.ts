import { brnPx } from '@spartan-ng/brain/core/pure';
import {
	type BrnOverlayPressCommand,
	type BrnOverlayPressEvent,
	type BrnOverlayPressResult,
	type BrnOverlayPressState,
	nextBrnOverlayPress,
} from './brn-overlay-press';

export type State = BrnOverlayPressState<string, string, string>;
export type Event = BrnOverlayPressEvent<string, string, string>;

const TOUCHING = { kind: 'started', x: brnPx(0), y: brnPx(0), path: ['t'], open: ['a'] } as const;

export const starts = {
	idle: { pointer: { kind: 'idle' }, seen: [], ignores: [], pages: [], touch: { kind: 'none' } },
	'idle/seen': { pointer: { kind: 'idle' }, seen: ['a'], ignores: [], pages: [], touch: { kind: 'none' } },
	'idle/ignoring': {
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
		pointer: { kind: 'down', path: ['x'], inside: [], press: 'p' },
		seen: ['a'],
		ignores: [],
		pages: [],
		touch: { kind: 'none' },
	},
	'down/inside': {
		pointer: { kind: 'down', path: ['x'], inside: ['a'], press: 'p' },
		seen: ['a'],
		ignores: [],
		pages: [],
		touch: { kind: 'none' },
	},
	released: {
		pointer: { kind: 'released', path: ['x'], within: [] },
		seen: ['a'],
		ignores: [],
		pages: [],
		touch: { kind: 'none' },
	},
	'released/within': {
		pointer: { kind: 'released', path: ['x'], within: ['a'] },
		seen: ['a'],
		ignores: [],
		pages: [],
		touch: { kind: 'none' },
	},
	'idle/paged': {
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
		pointer: { kind: 'idle' },
		seen: [],
		ignores: [],
		pages: [],
		touch: TOUCHING,
	},
	canceled: { pointer: { kind: 'canceled' }, seen: [], ignores: [], pages: [], touch: { kind: 'none' } },
	'down/touching': {
		pointer: { kind: 'down', path: ['x'], inside: [], press: 'p' },
		seen: ['a'],
		ignores: [],
		pages: [],
		touch: TOUCHING,
	},
	'released/touching': {
		pointer: { kind: 'released', path: ['x'], within: [] },
		seen: ['a'],
		ignores: [],
		pages: [],
		touch: TOUCHING,
	},
	'canceled/touching': { pointer: { kind: 'canceled' }, seen: [], ignores: [], pages: [], touch: TOUCHING },
} as const satisfies Record<string, State>;

export type Row = keyof typeof starts;

export const columns = {
	'pointer-down': { type: 'pointer-down', path: ['y'], button: 'primary', open: ['a', 'b'], inside: [], press: 'q' },
	'pointer-down/inside': {
		type: 'pointer-down',
		path: ['y'],
		button: 'primary',
		open: ['a', 'b'],
		inside: ['a'],
		press: 'q',
	},
	'pointer-down/other': {
		type: 'pointer-down',
		path: ['y'],
		button: 'other',
		open: ['a', 'b'],
		inside: [],
		press: 'q',
	},
	'pointer-up': { type: 'pointer-up', within: [], prevented: false },
	'pointer-up/within': { type: 'pointer-up', within: ['a'], prevented: false },
	'pointer-up/prevented': { type: 'pointer-up', within: [], prevented: true },
	'pointer-cancel': { type: 'pointer-cancel', prevented: false },
	'pointer-cancel/prevented': { type: 'pointer-cancel', prevented: true },
	click: { type: 'click', outside: ['a', 'b'] },
	'click/inside': { type: 'click', outside: [] },
	'press-end-elapsed': { type: 'press-end-elapsed' },
	'overlay-registered': { type: 'overlay-registered', overlay: 'a', present: ['p'] },
	'overlay-registered/unseen': { type: 'overlay-registered', overlay: 'c', present: ['p'] },
	'touch-started': { type: 'touch-started', fingers: 1, x: brnPx(0), y: brnPx(0), path: ['u'], open: ['a', 'b'] },
	'touch-started/two-fingers': {
		type: 'touch-started',
		fingers: 2,
		x: brnPx(0),
		y: brnPx(0),
		path: ['u'],
		open: ['a', 'b'],
	},
	'touch-moved': { type: 'touch-moved', fingers: 1, x: brnPx(6), y: brnPx(0) },
	'touch-moved/far': { type: 'touch-moved', fingers: 1, x: brnPx(12), y: brnPx(0) },
	'touch-moved/two-fingers': { type: 'touch-moved', fingers: 2, x: brnPx(12), y: brnPx(0) },
	'tree-emptied': { type: 'tree-emptied' },
} as const satisfies Record<string, Event>;

export type Column = keyof typeof columns;

const list = (items: readonly string[]): string => items.join('') || '-';

function describePointer(state: State): string {
	const pointer = state.pointer;
	switch (pointer.kind) {
		case 'idle':
		case 'canceled': {
			return pointer.kind;
		}
		case 'down': {
			return `down(${list(pointer.path)},inside=${list(pointer.inside)})`;
		}
		case 'released': {
			return `released(${list(pointer.path)},within=${list(pointer.within)})`;
		}
	}
}

function describeState(state: State): string {
	const ignores = state.ignores.map((ignore) => `${ignore.overlay}:${ignore.until}`).join(',') || '-';
	const pages = state.pages.map((page) => `${page.overlay}:${list(page.present)}`);
	const added = pages.length === 0 ? '' : ` pages=${pages.join(',')}`;
	const touch = state.touch.kind === 'started' ? ` touch=${list(state.touch.path)}(${list(state.touch.open)})` : '';
	return `${describePointer(state)} seen=${list(state.seen)} ignore=${ignores}${added}${touch}`;
}

function label(command: BrnOverlayPressCommand): string {
	switch (command.type) {
		case 'start-timer': {
			return `start-timer(${command.timer},${command.ms})`;
		}
		case 'cancel-timer': {
			return `cancel-timer(${command.timer})`;
		}
	}
}

function result(outcome: BrnOverlayPressResult<string, string>): string {
	switch (outcome.kind) {
		case 'none': {
			return '';
		}
		case 'click': {
			return `closes(${list(outcome.closes)})`;
		}
		case 'dragged': {
			return `dragged(${list(outcome.start.path)})`;
		}
	}
}

export function outcome(row: Row, column: Column): string {
	const step = nextBrnOverlayPress<string, string, string>(starts[row], columns[column]);
	return [describeState(step.state), step.commands.map(label).join(', '), result(step.result)].join(' | ');
}

export type Cells = { readonly [C in Column]: string };
