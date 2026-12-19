import { beforeAll, describe, expect, it } from 'vitest';
import { commands } from 'vitest/browser';
import {
	type BrnOverlayPressCommand,
	type BrnOverlayPressEvent,
	type BrnOverlayPressResult,
	type BrnOverlayPressState,
	nextBrnOverlayPress,
} from './brn-overlay-press';

type State = BrnOverlayPressState<string, string, string>;
type Event = BrnOverlayPressEvent<string, string, string>;

const starts = {
	idle: { pointer: { kind: 'idle' }, seen: [], ignores: [] },
	'idle/seen': { pointer: { kind: 'idle' }, seen: ['a'], ignores: [] },
	'idle/ignoring': {
		pointer: { kind: 'idle' },
		seen: ['a', 'b'],
		ignores: [
			{ overlay: 'a', until: 'click' },
			{ overlay: 'b', until: 'press-end' },
		],
	},
	down: { pointer: { kind: 'down', path: ['x'], inside: [], press: 'p' }, seen: ['a'], ignores: [] },
	'down/inside': { pointer: { kind: 'down', path: ['x'], inside: ['a'], press: 'p' }, seen: ['a'], ignores: [] },
	released: { pointer: { kind: 'released', path: ['x'], within: [] }, seen: ['a'], ignores: [] },
	'released/within': { pointer: { kind: 'released', path: ['x'], within: ['a'] }, seen: ['a'], ignores: [] },
	canceled: { pointer: { kind: 'canceled' }, seen: [], ignores: [] },
} as const satisfies Record<string, State>;

type Row = keyof typeof starts;

const columns = {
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
	'overlay-registered': { type: 'overlay-registered', overlay: 'a' },
	'overlay-registered/unseen': { type: 'overlay-registered', overlay: 'c' },
	'tree-emptied': { type: 'tree-emptied' },
} as const satisfies Record<string, Event>;

type Column = keyof typeof columns;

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
	return `${describePointer(state)} seen=${list(state.seen)} ignore=${ignores}`;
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

function outcome(row: Row, column: Column): string {
	const step = nextBrnOverlayPress<string, string, string>(starts[row], columns[column]);
	return [describeState(step.state), step.commands.map(label).join(', '), result(step.result)].join(' | ');
}

const table: { readonly [R in Row]: { readonly [C in Column]: string } } = {
	idle: {
		'pointer-down': 'down(y,inside=-) seen=ab ignore=- | cancel-timer(press-end) | ',
		'pointer-down/inside': 'down(y,inside=a) seen=ab ignore=- | cancel-timer(press-end) | ',
		'pointer-down/other': 'idle seen=- ignore=- | cancel-timer(press-end) | ',
		'pointer-up': 'idle seen=- ignore=- |  | ',
		'pointer-up/within': 'idle seen=- ignore=- |  | ',
		'pointer-up/prevented': 'idle seen=- ignore=- |  | ',
		'pointer-cancel': 'canceled seen=- ignore=- | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-cancel/prevented': 'canceled seen=- ignore=- | cancel-timer(press-end), start-timer(press-end,0) | ',
		click: 'idle seen=- ignore=- |  | closes(ab)',
		'click/inside': 'idle seen=- ignore=- |  | closes(-)',
		'press-end-elapsed': 'idle seen=- ignore=- |  | ',
		'overlay-registered': 'idle seen=- ignore=- |  | ',
		'overlay-registered/unseen': 'idle seen=- ignore=- |  | ',
		'tree-emptied': 'idle seen=- ignore=- | cancel-timer(press-end) | ',
	},
	'idle/seen': {
		'pointer-down': 'down(y,inside=-) seen=ab ignore=- | cancel-timer(press-end) | ',
		'pointer-down/inside': 'down(y,inside=a) seen=ab ignore=- | cancel-timer(press-end) | ',
		'pointer-down/other': 'idle seen=a ignore=- | cancel-timer(press-end) | ',
		'pointer-up': 'idle seen=a ignore=- |  | ',
		'pointer-up/within': 'idle seen=a ignore=- |  | ',
		'pointer-up/prevented': 'idle seen=a ignore=- |  | ',
		'pointer-cancel': 'canceled seen=- ignore=- | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-cancel/prevented': 'canceled seen=- ignore=- | cancel-timer(press-end), start-timer(press-end,0) | ',
		click: 'idle seen=a ignore=- |  | closes(ab)',
		'click/inside': 'idle seen=a ignore=- |  | closes(-)',
		'press-end-elapsed': 'idle seen=a ignore=- |  | ',
		'overlay-registered': 'idle seen=- ignore=- |  | ',
		'overlay-registered/unseen': 'idle seen=a ignore=- |  | ',
		'tree-emptied': 'idle seen=- ignore=- | cancel-timer(press-end) | ',
	},
	'idle/ignoring': {
		'pointer-down': 'down(y,inside=-) seen=ab ignore=- | cancel-timer(press-end) | ',
		'pointer-down/inside': 'down(y,inside=a) seen=ab ignore=a:click | cancel-timer(press-end) | ',
		'pointer-down/other': 'idle seen=ab ignore=- | cancel-timer(press-end) | ',
		'pointer-up': 'idle seen=ab ignore=a:click,b:press-end |  | ',
		'pointer-up/within': 'idle seen=ab ignore=a:click,b:press-end |  | ',
		'pointer-up/prevented': 'idle seen=ab ignore=a:click,b:press-end |  | ',
		'pointer-cancel':
			'canceled seen=- ignore=a:click,b:press-end | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-cancel/prevented':
			'canceled seen=- ignore=a:click,b:press-end | cancel-timer(press-end), start-timer(press-end,0) | ',
		click: 'idle seen=ab ignore=- |  | closes(-)',
		'click/inside': 'idle seen=ab ignore=a:click,b:press-end |  | closes(-)',
		'press-end-elapsed': 'idle seen=ab ignore=a:click |  | ',
		'overlay-registered': 'idle seen=b ignore=b:press-end |  | ',
		'overlay-registered/unseen': 'idle seen=ab ignore=a:click,b:press-end |  | ',
		'tree-emptied': 'idle seen=- ignore=- | cancel-timer(press-end) | ',
	},
	down: {
		'pointer-down': 'down(y,inside=-) seen=ab ignore=- | cancel-timer(press-end) | ',
		'pointer-down/inside': 'down(y,inside=a) seen=ab ignore=- | cancel-timer(press-end) | ',
		'pointer-down/other': 'idle seen=a ignore=- | cancel-timer(press-end) | ',
		'pointer-up': 'released(x,within=-) seen=a ignore=- | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-up/within': 'released(x,within=a) seen=a ignore=- | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-up/prevented':
			'released(x,within=-) seen=a ignore=- | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-cancel': 'canceled seen=- ignore=- | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-cancel/prevented': 'canceled seen=- ignore=- | cancel-timer(press-end), start-timer(press-end,0) | ',
		click: 'idle seen=a ignore=- |  | closes(ab)',
		'click/inside': 'idle seen=a ignore=- |  | closes(-)',
		'press-end-elapsed': 'down(x,inside=-) seen=a ignore=- |  | ',
		'overlay-registered': 'down(x,inside=-) seen=- ignore=- |  | ',
		'overlay-registered/unseen': 'down(x,inside=-) seen=a ignore=- |  | ',
		'tree-emptied': 'idle seen=- ignore=- | cancel-timer(press-end) | ',
	},
	'down/inside': {
		'pointer-down': 'down(y,inside=-) seen=ab ignore=- | cancel-timer(press-end) | ',
		'pointer-down/inside': 'down(y,inside=a) seen=ab ignore=- | cancel-timer(press-end) | ',
		'pointer-down/other': 'idle seen=a ignore=- | cancel-timer(press-end) | ',
		'pointer-up': 'released(x,within=-) seen=a ignore=a:click | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-up/within': 'released(x,within=a) seen=a ignore=- | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-up/prevented':
			'released(x,within=-) seen=a ignore=a:press-end | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-cancel': 'canceled seen=- ignore=- | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-cancel/prevented':
			'canceled seen=- ignore=a:press-end | cancel-timer(press-end), start-timer(press-end,0) | ',
		click: 'idle seen=a ignore=- |  | closes(ab)',
		'click/inside': 'idle seen=a ignore=- |  | closes(-)',
		'press-end-elapsed': 'down(x,inside=a) seen=a ignore=- |  | ',
		'overlay-registered': 'down(x,inside=a) seen=- ignore=- |  | ',
		'overlay-registered/unseen': 'down(x,inside=a) seen=a ignore=- |  | ',
		'tree-emptied': 'idle seen=- ignore=- | cancel-timer(press-end) | ',
	},
	released: {
		'pointer-down': 'down(y,inside=-) seen=ab ignore=- | cancel-timer(press-end) | ',
		'pointer-down/inside': 'down(y,inside=a) seen=ab ignore=- | cancel-timer(press-end) | ',
		'pointer-down/other': 'idle seen=a ignore=- | cancel-timer(press-end) | ',
		'pointer-up': 'released(x,within=-) seen=a ignore=- | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-up/within': 'released(x,within=a) seen=a ignore=- | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-up/prevented':
			'released(x,within=-) seen=a ignore=- | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-cancel': 'canceled seen=- ignore=- | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-cancel/prevented': 'canceled seen=- ignore=- | cancel-timer(press-end), start-timer(press-end,0) | ',
		click: 'idle seen=a ignore=- |  | closes(ab)',
		'click/inside': 'idle seen=a ignore=- |  | closes(-)',
		'press-end-elapsed': 'idle seen=a ignore=- |  | ',
		'overlay-registered': 'released(x,within=-) seen=- ignore=- |  | ',
		'overlay-registered/unseen': 'released(x,within=-) seen=a ignore=- |  | ',
		'tree-emptied': 'idle seen=- ignore=- | cancel-timer(press-end) | ',
	},
	'released/within': {
		'pointer-down': 'down(y,inside=-) seen=ab ignore=- | cancel-timer(press-end) | ',
		'pointer-down/inside': 'down(y,inside=a) seen=ab ignore=- | cancel-timer(press-end) | ',
		'pointer-down/other': 'idle seen=a ignore=- | cancel-timer(press-end) | ',
		'pointer-up': 'released(x,within=a) seen=a ignore=- | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-up/within': 'released(x,within=a) seen=a ignore=- | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-up/prevented':
			'released(x,within=a) seen=a ignore=- | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-cancel': 'canceled seen=- ignore=- | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-cancel/prevented': 'canceled seen=- ignore=- | cancel-timer(press-end), start-timer(press-end,0) | ',
		click: 'idle seen=a ignore=- |  | closes(b)',
		'click/inside': 'idle seen=a ignore=- |  | closes(-)',
		'press-end-elapsed': 'idle seen=a ignore=- |  | ',
		'overlay-registered': 'released(x,within=a) seen=- ignore=- |  | ',
		'overlay-registered/unseen': 'released(x,within=a) seen=a ignore=- |  | ',
		'tree-emptied': 'idle seen=- ignore=- | cancel-timer(press-end) | ',
	},
	canceled: {
		'pointer-down': 'down(y,inside=-) seen=ab ignore=- | cancel-timer(press-end) | ',
		'pointer-down/inside': 'down(y,inside=a) seen=ab ignore=- | cancel-timer(press-end) | ',
		'pointer-down/other': 'idle seen=- ignore=- | cancel-timer(press-end) | ',
		'pointer-up': 'canceled seen=- ignore=- |  | ',
		'pointer-up/within': 'canceled seen=- ignore=- |  | ',
		'pointer-up/prevented': 'canceled seen=- ignore=- |  | ',
		'pointer-cancel': 'canceled seen=- ignore=- | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-cancel/prevented': 'canceled seen=- ignore=- | cancel-timer(press-end), start-timer(press-end,0) | ',
		click: 'idle seen=- ignore=- |  | closes(ab)',
		'click/inside': 'idle seen=- ignore=- |  | closes(-)',
		'press-end-elapsed': 'idle seen=- ignore=- |  | ',
		'overlay-registered': 'canceled seen=- ignore=- |  | ',
		'overlay-registered/unseen': 'canceled seen=- ignore=- |  | ',
		'tree-emptied': 'idle seen=- ignore=- | cancel-timer(press-end) | ',
	},
};

function declared(source: string, union: string, discriminant: string): string[] {
	const start = source.indexOf(`export type ${union}`);
	if (start === -1) throw new Error(`${union} is not declared in brn-overlay-press.ts`);
	const end = source.indexOf('\n\n', start);
	const block = source.slice(start, end === -1 ? undefined : end);
	const found = [...block.matchAll(new RegExp(`\\b${discriminant}: '([^']+)'`, 'g'))].map((match) => match[1] ?? '');
	return [...new Set(found)].sort();
}

const segment = (key: string): string => key.split('/')[0] ?? '';

describe('overlay press transition table', () => {
	let pointerKinds: string[] = [];
	let eventTypes: string[] = [];

	beforeAll(async () => {
		const source = await commands.readFile('popover-next/src/lib/model/brn-overlay-press.ts');
		pointerKinds = declared(source, 'BrnOverlayPointer', 'kind');
		eventTypes = declared(source, 'BrnOverlayPressEvent', 'type');
	});

	it('has a row for every pointer kind declared in BrnOverlayPointer, and no other row', () => {
		expect(pointerKinds).toEqual(['canceled', 'down', 'idle', 'released']);
		expect([...new Set(Object.keys(table).map(segment))].sort()).toEqual(pointerKinds);
	});

	it('has a column for every event type declared in BrnOverlayPressEvent, and no other column', () => {
		expect([...new Set(Object.keys(columns).map(segment))].sort()).toEqual(eventTypes);
	});

	it('lists every column in every row', () => {
		for (const row of Object.values(table)) expect(Object.keys(row).sort()).toEqual(Object.keys(columns).sort());
	});

	for (const row of Object.keys(table) as Row[]) {
		describe(row, () => {
			for (const column of Object.keys(columns) as Column[]) {
				it(`${column} gives ${table[row][column]}`, () => {
					expect(outcome(row, column)).toBe(table[row][column]);
				});
			}
		});
	}
});
