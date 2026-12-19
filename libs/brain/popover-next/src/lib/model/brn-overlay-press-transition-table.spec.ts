import { beforeAll, describe, expect, it } from 'vitest';
import { commands } from 'vitest/browser';
import {
	type BrnOverlayPressCommand,
	type BrnOverlayPressEvent,
	type BrnOverlayPressResult,
	type BrnOverlayPressState,
	nextBrnOverlayPress,
} from './brn-overlay-press';

type State = BrnOverlayPressState<string, string>;
type Event = BrnOverlayPressEvent<string, string>;

const starts = {
	idle: { pointer: { kind: 'idle' }, seen: [] },
	'idle/seen': { pointer: { kind: 'idle' }, seen: ['a'] },
	down: { pointer: { kind: 'down', path: ['x'] }, seen: ['a'] },
	released: { pointer: { kind: 'released', path: ['x'] }, seen: ['a'] },
	canceled: { pointer: { kind: 'canceled' }, seen: [] },
} as const satisfies Record<string, State>;

type Row = keyof typeof starts;

const columns = {
	'pointer-down': { type: 'pointer-down', path: ['y'], button: 'primary', open: ['a', 'b'] },
	'pointer-down/other': { type: 'pointer-down', path: ['y'], button: 'other', open: ['a', 'b'] },
	'pointer-up': { type: 'pointer-up' },
	'pointer-cancel': { type: 'pointer-cancel' },
	click: { type: 'click' },
	'press-end-elapsed': { type: 'press-end-elapsed' },
	'overlay-registered': { type: 'overlay-registered', overlay: 'a' },
	'overlay-registered/unseen': { type: 'overlay-registered', overlay: 'b' },
	'tree-emptied': { type: 'tree-emptied' },
} as const satisfies Record<string, Event>;

type Column = keyof typeof columns;

function describeState(state: State): string {
	const pointer = state.pointer;
	const kind =
		pointer.kind === 'down' || pointer.kind === 'released' ? `${pointer.kind}(${pointer.path.join('')})` : pointer.kind;
	return `${kind} seen=${state.seen.join('') || '-'}`;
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
			return `click(start=${outcome.start?.join('') ?? '-'},seen=${outcome.seen.join('') || '-'})`;
		}
	}
}

function outcome(row: Row, column: Column): string {
	const step = nextBrnOverlayPress<string, string>(starts[row], columns[column]);
	return [describeState(step.state), step.commands.map(label).join(', '), result(step.result)].join(' | ');
}

const table: { readonly [R in Row]: { readonly [C in Column]: string } } = {
	idle: {
		'pointer-down': 'down(y) seen=ab | cancel-timer(press-end) | ',
		'pointer-down/other': 'idle seen=- | cancel-timer(press-end) | ',
		'pointer-up': 'idle seen=- |  | ',
		'pointer-cancel': 'canceled seen=- | cancel-timer(press-end), start-timer(press-end,0) | ',
		click: 'idle seen=- | cancel-timer(press-end) | click(start=-,seen=-)',
		'press-end-elapsed': 'idle seen=- |  | ',
		'overlay-registered': 'idle seen=- |  | ',
		'overlay-registered/unseen': 'idle seen=- |  | ',
		'tree-emptied': 'idle seen=- | cancel-timer(press-end) | ',
	},
	'idle/seen': {
		'pointer-down': 'down(y) seen=ab | cancel-timer(press-end) | ',
		'pointer-down/other': 'idle seen=a | cancel-timer(press-end) | ',
		'pointer-up': 'idle seen=a |  | ',
		'pointer-cancel': 'canceled seen=- | cancel-timer(press-end), start-timer(press-end,0) | ',
		click: 'idle seen=a | cancel-timer(press-end) | click(start=-,seen=a)',
		'press-end-elapsed': 'idle seen=a |  | ',
		'overlay-registered': 'idle seen=- |  | ',
		'overlay-registered/unseen': 'idle seen=a |  | ',
		'tree-emptied': 'idle seen=- | cancel-timer(press-end) | ',
	},
	down: {
		'pointer-down': 'down(y) seen=ab | cancel-timer(press-end) | ',
		'pointer-down/other': 'idle seen=a | cancel-timer(press-end) | ',
		'pointer-up': 'released(x) seen=a | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-cancel': 'canceled seen=- | cancel-timer(press-end), start-timer(press-end,0) | ',
		click: 'idle seen=a | cancel-timer(press-end) | click(start=x,seen=a)',
		'press-end-elapsed': 'down(x) seen=a |  | ',
		'overlay-registered': 'down(x) seen=- |  | ',
		'overlay-registered/unseen': 'down(x) seen=a |  | ',
		'tree-emptied': 'idle seen=- | cancel-timer(press-end) | ',
	},
	released: {
		'pointer-down': 'down(y) seen=ab | cancel-timer(press-end) | ',
		'pointer-down/other': 'idle seen=a | cancel-timer(press-end) | ',
		'pointer-up': 'released(x) seen=a | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-cancel': 'canceled seen=- | cancel-timer(press-end), start-timer(press-end,0) | ',
		click: 'idle seen=a | cancel-timer(press-end) | click(start=x,seen=a)',
		'press-end-elapsed': 'idle seen=a |  | ',
		'overlay-registered': 'released(x) seen=- |  | ',
		'overlay-registered/unseen': 'released(x) seen=a |  | ',
		'tree-emptied': 'idle seen=- | cancel-timer(press-end) | ',
	},
	canceled: {
		'pointer-down': 'down(y) seen=ab | cancel-timer(press-end) | ',
		'pointer-down/other': 'idle seen=- | cancel-timer(press-end) | ',
		'pointer-up': 'canceled seen=- |  | ',
		'pointer-cancel': 'canceled seen=- | cancel-timer(press-end), start-timer(press-end,0) | ',
		click: 'idle seen=- | cancel-timer(press-end) | click(start=-,seen=-)',
		'press-end-elapsed': 'idle seen=- |  | ',
		'overlay-registered': 'canceled seen=- |  | ',
		'overlay-registered/unseen': 'canceled seen=- |  | ',
		'tree-emptied': 'idle seen=- | cancel-timer(press-end) | ',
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
