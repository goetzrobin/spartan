import { beforeAll, describe, expect, it } from 'vitest';
import { commands } from 'vitest/browser';
import { nextBrnOverlayPress } from './brn-overlay-press';
import {
	type Cells,
	type Column,
	columns,
	type Event,
	outcome,
	type Row,
	starts,
} from './brn-overlay-press-table-fixture.test';
import { idleRows } from './brn-overlay-press-table-idle.test';
import { pressedRows } from './brn-overlay-press-table-pressed.test';
import { scrollbarRows } from './brn-overlay-press-table-scrollbar.test';
import { tappingRows } from './brn-overlay-press-table-tapping.test';
import { touchingRows } from './brn-overlay-press-table-touching.test';
import { watchedRows } from './brn-overlay-press-table-watched.test';

const table: { readonly [R in Row]: Cells } = {
	...idleRows,
	...pressedRows,
	...touchingRows,
	...watchedRows,
	...tappingRows,
	...scrollbarRows,
};

function declared(source: string, union: string, discriminant: string): string[] {
	const start = source.indexOf(`export type ${union}`);
	if (start === -1) throw new Error(`${union} is not declared`);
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

	it('has a row for every pair of a pointer kind and a touch kind declared in BrnOverlayTouch', async () => {
		const touchSource = await commands.readFile('popover-next/src/lib/model/brn-overlay-touch.ts');
		expect(declared(touchSource, 'BrnOverlayTouch', 'kind')).toEqual(['lifted', 'none', 'started', 'watched']);
		const kinds = new Set(Object.values(starts).map(({ pointer, touch }) => `${pointer.kind} ${touch.kind}`));
		for (const pointer of pointerKinds)
			for (const touch of ['none', 'started', 'watched', 'lifted']) expect([...kinds]).toContain(`${pointer} ${touch}`);
	});

	it('has a touching row for every pointer kind, so a started touch never changes the pointer and a pointer never that touch', () => {
		const touching = Object.keys(table).filter((row) => row.endsWith('/touching'));
		expect(touching.map(segment).sort()).toEqual(pointerKinds);
		const stripped = (cell: string) => cell.replace(/ touch=\S+/, '').replace(/ \| dragged\(t\)$/, ' | ');
		const pointerColumns = (Object.keys(columns) as Column[]).filter((column) => !column.startsWith('touch-'));
		for (const kind of ['down', 'released', 'canceled'] as const) {
			const plain = table[kind];
			const touched = table[`${kind}/touching`];
			for (const column of pointerColumns) expect(stripped(touched[column])).toBe(plain[column]);
			expect(touched['touch-moved/far']).toMatch(/dragged\(t\)$/);
		}
	});

	it('decides the touch and the pointer apart in the watched and lifted rows', () => {
		const touchPart = / (?:touch|watched)=\S+| lifted\(\S+\)/;
		const touchOf = (cell: string) => touchPart.exec(cell.split(' | ')[0] ?? '')?.[0] ?? '';
		const pointerOf = (cell: string) => (cell.split(' | ')[0] ?? '').replace(touchPart, '');
		const effects = (cell: string) => cell.slice(cell.indexOf(' | '));
		const all = Object.keys(columns) as Column[];
		const ofTouch = all.filter((column) => column.startsWith('touch-') || column.startsWith('mouse-down'));
		for (const kind of ['down', 'released', 'canceled'] as const) {
			for (const touch of ['watched', 'lifted'] as const) {
				const row = table[`${kind}/${touch}`];
				for (const column of all) {
					expect(pointerOf(row[column])).toBe(pointerOf(table[kind][column]));
					expect(touchOf(row[column])).toBe(touchOf(table[`idle/${touch}`][column]));
				}
				for (const column of ofTouch) expect(effects(row[column])).toBe(effects(table[`idle/${touch}`][column]));
			}
		}
	});

	it('has a column for every event type declared in BrnOverlayPressEvent, and no other column', () => {
		expect([...new Set(Object.keys(columns).map(segment))].sort()).toEqual(eventTypes);
	});

	it('lists every column in every row', () => {
		for (const row of Object.values(table)) expect(Object.keys(row).sort()).toEqual(Object.keys(columns).sort());
	});

	it('remembers the input of the last press or touch until the next one, or until no overlay is open', () => {
		const inputAfter = (row: Row, event: Event) => nextBrnOverlayPress(starts[row], event).state.input;
		const all = Object.keys(columns) as Column[];
		const turned = (row: Row) => all.filter((column) => inputAfter(row, columns[column]) !== starts[row].input);
		const presses = all.filter((column) => column.startsWith('pointer-down'));
		expect(turned('idle')).toEqual(['touch-started', 'touch-started/two-fingers', 'touch-started/sloppy']);
		expect(turned('idle/watched').sort()).toEqual([...presses, 'tree-emptied'].sort());
		expect(inputAfter('idle', { ...columns['pointer-down'], input: 'touch' })).toBe('touch');
		expect(inputAfter('idle/watched', { ...columns['pointer-down'], input: 'touch' })).toBe('touch');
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
