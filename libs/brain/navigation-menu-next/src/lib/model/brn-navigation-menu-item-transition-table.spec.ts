import { describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import {
	type BrnNavigationMenuItemEvent,
	type BrnNavigationMenuItemState,
	initialBrnNavigationMenuItem,
	nextBrnNavigationMenuItem,
} from './brn-navigation-menu-item-model';

type State = BrnNavigationMenuItemState<string, string>;
type Event = BrnNavigationMenuItemEvent<string, string>;

const starts = {
	live: initialBrnNavigationMenuItem<string, string>(),
	'live/attached': { kind: 'live', trigger: 't1', content: 'c1', pointer: 'touch' },
} satisfies Record<string, State>;

const columns = {
	'trigger-attached': { type: 'trigger-attached', trigger: 't1' },
	'trigger-attached/new': { type: 'trigger-attached', trigger: 't2' },
	'trigger-detached': { type: 'trigger-detached', trigger: 't1' },
	'trigger-detached/other': { type: 'trigger-detached', trigger: 't2' },
	'content-attached': { type: 'content-attached', content: 'c1' },
	'content-attached/new': { type: 'content-attached', content: 'c2' },
	'content-detached': { type: 'content-detached', content: 'c1' },
	'content-detached/other': { type: 'content-detached', content: 'c2' },
	'trigger-pointer-down': { type: 'trigger-pointer-down', pointer: 'pen' },
	'trigger-pointer-down/mouse': { type: 'trigger-pointer-down', pointer: 'mouse' },
} satisfies Record<string, Event>;

type Row = keyof typeof starts;
type ColumnName = keyof typeof columns;

const table: Record<Row, Record<ColumnName, string>> = {
	live: {
		'trigger-attached': 'live | t1 | - | mouse | []',
		'trigger-attached/new': 'live | t2 | - | mouse | []',
		'trigger-detached': 'live | - | - | mouse | []',
		'trigger-detached/other': 'live | - | - | mouse | []',
		'content-attached': 'live | - | c1 | mouse | []',
		'content-attached/new': 'live | - | c2 | mouse | []',
		'content-detached': 'live | - | - | mouse | []',
		'content-detached/other': 'live | - | - | mouse | []',
		'trigger-pointer-down': 'live | - | - | pen | []',
		'trigger-pointer-down/mouse': 'live | - | - | mouse | []',
	},
	'live/attached': {
		'trigger-attached': 'live | t1 | c1 | touch | []',
		'trigger-attached/new': 'live | t2 | c1 | touch | []',
		'trigger-detached': 'live | - | c1 | touch | []',
		'trigger-detached/other': 'live | t1 | c1 | touch | []',
		'content-attached': 'live | t1 | c1 | touch | []',
		'content-attached/new': 'live | t1 | c2 | touch | []',
		'content-detached': 'live | t1 | - | touch | []',
		'content-detached/other': 'live | t1 | c1 | touch | []',
		'trigger-pointer-down': 'live | t1 | c1 | pen | []',
		'trigger-pointer-down/mouse': 'live | t1 | c1 | mouse | []',
	},
};

function outcomeOf(row: Row, column: ColumnName): string {
	const step = nextBrnNavigationMenuItem<string, string>(starts[row], columns[column]);
	const { state } = step;
	return [state.kind, state.trigger ?? '-', state.content ?? '-', state.pointer, JSON.stringify(step.commands)].join(
		' | ',
	);
}

function declared(source: string, union: string, discriminant: string): string[] {
	const start = source.indexOf(`export ${union}`);
	if (start === -1) throw new Error(`${union} is not declared in brn-navigation-menu-item-model.ts`);
	const end = source.indexOf('\n\n', start);
	const block = source.slice(start, end === -1 ? undefined : end);
	const found = [...block.matchAll(new RegExp(`\\b${discriminant}: '([^']+)'`, 'g'))].map((match) => match[1] ?? '');
	return [...new Set(found)].sort();
}

function typeOf(column: string): string {
	return column.split('/')[0] ?? column;
}

describe('navigation menu item transition table', () => {
	for (const row of Object.keys(table) as Row[]) {
		describe(row, () => {
			for (const column of Object.keys(table[row]) as ColumnName[]) {
				test(column, () => {
					expect(outcomeOf(row, column)).toBe(table[row][column]);
				});
			}
		});
	}

	describe('coverage', () => {
		let stateKinds: string[] = [];
		let eventTypes: string[] = [];

		it('reads the declared kinds and event types', async () => {
			const source = await commands.readFile('navigation-menu-next/src/lib/model/brn-navigation-menu-item-model.ts');
			stateKinds = declared(source, 'interface BrnNavigationMenuItemState', 'kind');
			eventTypes = declared(source, 'type BrnNavigationMenuItemEvent', 'type');
			expect(eventTypes.length).toBeGreaterThan(0);
		});

		it('has a row for every state kind', () => {
			expect([...new Set(Object.keys(table).map(typeOf))].sort()).toEqual(stateKinds);
		});

		it('has a column for every event type, and every row has every column', () => {
			expect([...new Set(Object.keys(columns).map(typeOf))].sort()).toEqual(eventTypes);
			expect(Object.entries(columns).map(([column, sent]) => [column, sent.type])).toEqual(
				Object.keys(columns).map((column) => [column, typeOf(column)]),
			);
			for (const row of Object.keys(table) as Row[]) expect(Object.keys(table[row])).toEqual(Object.keys(columns));
		});
	});
});
