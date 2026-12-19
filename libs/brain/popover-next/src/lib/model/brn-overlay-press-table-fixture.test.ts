import {
	type BrnOverlayPressCommand,
	type BrnOverlayPressEvent,
	type BrnOverlayPressResult,
	type BrnOverlayPressState,
	nextBrnOverlayPress,
} from './brn-overlay-press';

export type State = BrnOverlayPressState<string, string, string>;
export type Event = BrnOverlayPressEvent<string, string, string>;

export const starts = {
	idle: { pointer: { kind: 'idle' }, seen: [], ignores: [], pages: [] },
	'idle/seen': { pointer: { kind: 'idle' }, seen: ['a'], ignores: [], pages: [] },
	'idle/ignoring': {
		pointer: { kind: 'idle' },
		seen: ['a', 'b'],
		ignores: [
			{ overlay: 'a', until: 'click' },
			{ overlay: 'b', until: 'press-end' },
		],
		pages: [],
	},
	down: { pointer: { kind: 'down', path: ['x'], inside: [], press: 'p' }, seen: ['a'], ignores: [], pages: [] },
	'down/inside': {
		pointer: { kind: 'down', path: ['x'], inside: ['a'], press: 'p' },
		seen: ['a'],
		ignores: [],
		pages: [],
	},
	released: { pointer: { kind: 'released', path: ['x'], within: [] }, seen: ['a'], ignores: [], pages: [] },
	'released/within': { pointer: { kind: 'released', path: ['x'], within: ['a'] }, seen: ['a'], ignores: [], pages: [] },
	'idle/paged': {
		pointer: { kind: 'idle' },
		seen: ['a'],
		ignores: [],
		pages: [
			{ overlay: 'a', present: ['m'] },
			{ overlay: 'b', present: ['m', 'n'] },
		],
	},
	canceled: { pointer: { kind: 'canceled' }, seen: [], ignores: [], pages: [] },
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
	return `${describePointer(state)} seen=${list(state.seen)} ignore=${ignores}${added}`;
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

function result(outcome: BrnOverlayPressResult<string>): string {
	switch (outcome.kind) {
		case 'none': {
			return '';
		}
		case 'click': {
			return `closes(${list(outcome.closes)})`;
		}
	}
}

export function outcome(row: Row, column: Column): string {
	const step = nextBrnOverlayPress<string, string, string>(starts[row], columns[column]);
	return [describeState(step.state), step.commands.map(label).join(', '), result(step.result)].join(' | ');
}
