import { beforeAll, describe, expect, it } from 'vitest';
import { commands } from 'vitest/browser';
import { type Cells, type Column, columns, outcome, type Row } from './brn-overlay-press-table-fixture.test';
import { idleRows } from './brn-overlay-press-table-idle.test';
import { pressedRows } from './brn-overlay-press-table-pressed.test';
import { touchingRows } from './brn-overlay-press-table-touching.test';

const table: { readonly [R in Row]: Cells } = { ...idleRows, ...pressedRows, ...touchingRows };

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

	it('has a touching row for the started touch kind declared in BrnOverlayTouch', async () => {
		const touchSource = await commands.readFile('popover-next/src/lib/model/brn-overlay-touch.ts');
		expect(declared(touchSource, 'BrnOverlayTouch', 'kind')).toEqual(['none', 'started']);
		expect(Object.keys(table)).toContain('idle/touching');
	});

	it('has a touching row for every pointer kind, so a touch never changes the pointer and a pointer never the touch', () => {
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
