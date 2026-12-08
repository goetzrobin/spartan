import { brnPx } from '@spartan-ng/brain/core';
import { describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import { brnCurrentLayout } from './brn-resizable-derived';
import { constraints, testContext } from './brn-resizable-harness.test';
import type { BrnResizableState } from './brn-resizable-model';
import { nextBrnResizableState } from './brn-resizable-steps';
import {
	type ColumnName,
	columns,
	outcomeOf,
	REGION,
	type Row,
	rowOf,
	starts,
} from './brn-resizable-table-fixture.test';

const table: Record<Row, Record<ColumnName, string>> = {
	'unmeasured/idle': {
		measured:
			'resolved/idle | a50 b50 | ignored | report-layout 50,50; complete-layout 50,50; save-layout spartan-resizable:g:a:b; panel-resized a 50; panel-resized b 50',
		'measured/zero': 'unmeasured/idle | - | ignored | ',
		'panel-added': 'unmeasured/idle | - | ignored | ',
		'panel-added/awaiting-others': 'unmeasured/idle | - | ignored | ',
		'panel-removed': 'unmeasured/idle | - | ignored | ',
		'panel-removed/awaiting-others': 'unmeasured/idle | - | ignored | ',
		'panel-input-changed': 'unmeasured/idle | - | ignored | ',
		'layout-input-changed': 'unmeasured/idle | - | ignored | ',
		'layout-input-changed/wrong-length': 'unmeasured/idle | - | ignored | ',
		destroyed: 'destroyed | - | ignored | ',
		'pointer-moved': 'unmeasured/hovering | - | ignored | ',
		'pointer-moved/no-region': 'unmeasured/idle | - | ignored | ',
		'pointer-left': 'unmeasured/idle | - | ignored | ',
		'pointer-pressed': 'unmeasured/idle | - | ignored | ',
		'pointer-pressed/secondary-button': 'unmeasured/idle | - | ignored | ',
		'pointer-pressed/inert-handle': 'unmeasured/idle | - | ignored | ',
		'pointer-pressed/no-region': 'unmeasured/idle | - | ignored | ',
		'pointer-released': 'unmeasured/idle | - | ignored | ',
		'pointer-released/no-region': 'unmeasured/idle | - | ignored | ',
		'pointer-cancelled': 'unmeasured/idle | - | ignored | ',
		'pointer-capture-lost': 'unmeasured/idle | - | ignored | ',
		'key-pressed': 'unmeasured/idle | - | ignored | ',
		'key-pressed/inert-handle': 'unmeasured/idle | - | ignored | ',
		'cycle-key-pressed': 'unmeasured/idle | - | consumed | focus-handle h2',
		'cycle-key-pressed/disabled': 'unmeasured/idle | - | ignored | ',
		'handle-double-clicked': 'unmeasured/idle | - | ignored | ',
		'handle-double-clicked/default-size': 'unmeasured/idle | - | ignored | ',
		'program-layout': 'unmeasured/idle | - | ignored | ',
		'program-resize': 'unmeasured/idle | - | ignored | ',
		'program-collapse': 'unmeasured/idle | - | ignored | ',
		'program-expand': 'unmeasured/idle | - | ignored | ',
	},
	'unmeasured/hovering': {
		measured:
			'resolved/hovering | a50 b50 | ignored | report-layout 50,50; complete-layout 50,50; save-layout spartan-resizable:g:a:b; panel-resized a 50; panel-resized b 50',
		'measured/zero': 'unmeasured/hovering | - | ignored | ',
		'panel-added': 'unmeasured/hovering | - | ignored | ',
		'panel-added/awaiting-others': 'unmeasured/hovering | - | ignored | ',
		'panel-removed': 'unmeasured/idle | - | ignored | ',
		'panel-removed/awaiting-others': 'unmeasured/idle | - | ignored | ',
		'panel-input-changed': 'unmeasured/hovering | - | ignored | ',
		'layout-input-changed': 'unmeasured/hovering | - | ignored | ',
		'layout-input-changed/wrong-length': 'unmeasured/hovering | - | ignored | ',
		destroyed: 'destroyed | - | ignored | ',
		'pointer-moved': 'unmeasured/hovering | - | ignored | ',
		'pointer-moved/no-region': 'unmeasured/idle | - | ignored | ',
		'pointer-left': 'unmeasured/idle | - | ignored | ',
		'pointer-pressed': 'unmeasured/hovering | - | ignored | ',
		'pointer-pressed/secondary-button': 'unmeasured/hovering | - | ignored | ',
		'pointer-pressed/inert-handle': 'unmeasured/hovering | - | ignored | ',
		'pointer-pressed/no-region': 'unmeasured/hovering | - | ignored | ',
		'pointer-released': 'unmeasured/hovering | - | ignored | ',
		'pointer-released/no-region': 'unmeasured/hovering | - | ignored | ',
		'pointer-cancelled': 'unmeasured/hovering | - | ignored | ',
		'pointer-capture-lost': 'unmeasured/hovering | - | ignored | ',
		'key-pressed': 'unmeasured/hovering | - | ignored | ',
		'key-pressed/inert-handle': 'unmeasured/hovering | - | ignored | ',
		'cycle-key-pressed': 'unmeasured/hovering | - | consumed | focus-handle h2',
		'cycle-key-pressed/disabled': 'unmeasured/hovering | - | ignored | ',
		'handle-double-clicked': 'unmeasured/hovering | - | ignored | ',
		'handle-double-clicked/default-size': 'unmeasured/hovering | - | ignored | ',
		'program-layout': 'unmeasured/hovering | - | ignored | ',
		'program-resize': 'unmeasured/hovering | - | ignored | ',
		'program-collapse': 'unmeasured/hovering | - | ignored | ',
		'program-expand': 'unmeasured/hovering | - | ignored | ',
	},
	'resolved/idle': {
		measured: 'resolved/idle | a50 b50 | ignored | ',
		'measured/zero': 'resolved/idle | a50 b50 | ignored | ',
		'panel-added':
			'resolved/idle | a33.33 b33.33 c33.33 | ignored | report-layout 33.33,33.33,33.33; complete-layout 33.33,33.33,33.33; save-layout spartan-resizable:g:a:b:c; panel-resized a 33.33; panel-resized b 33.33; panel-resized c 33.33',
		'panel-added/awaiting-others': 'resolved/idle | a50 b50 | ignored | ',
		'panel-removed':
			'resolved/idle | a100 | ignored | report-layout 100; complete-layout 100; save-layout spartan-resizable:g:a; panel-resized a 100',
		'panel-removed/awaiting-others': 'resolved/idle | a50 b50 | ignored | ',
		'panel-input-changed':
			'resolved/idle | a70 b30 | ignored | report-layout 70,30; complete-layout 70,30; save-layout spartan-resizable:g:a:b; panel-resized a 70; panel-resized b 30',
		'layout-input-changed':
			'resolved/idle | a30 b70 | ignored | report-layout 30,70; complete-layout 30,70; save-layout spartan-resizable:g:a:b; panel-resized a 30; panel-resized b 70',
		'layout-input-changed/wrong-length': 'resolved/idle | a50 b50 | ignored | ',
		destroyed: 'destroyed | - | ignored | ',
		'pointer-moved': 'resolved/hovering | a50 b50 | ignored | ',
		'pointer-moved/no-region': 'resolved/idle | a50 b50 | ignored | ',
		'pointer-left': 'resolved/idle | a50 b50 | ignored | ',
		'pointer-pressed': 'resolved/dragging | a50 b50 | consumed | capture-pointer 1; focus-handle h; drag-started',
		'pointer-pressed/secondary-button': 'resolved/idle | a50 b50 | ignored | ',
		'pointer-pressed/inert-handle': 'resolved/idle | a50 b50 | ignored | ',
		'pointer-pressed/no-region': 'resolved/idle | a50 b50 | ignored | ',
		'pointer-released': 'resolved/idle | a50 b50 | ignored | ',
		'pointer-released/no-region': 'resolved/idle | a50 b50 | ignored | ',
		'pointer-cancelled': 'resolved/idle | a50 b50 | ignored | ',
		'pointer-capture-lost': 'resolved/idle | a50 b50 | ignored | ',
		'key-pressed':
			'resolved/idle | a55 b45 | consumed | report-layout 55,45; complete-layout 55,45; save-layout spartan-resizable:g:a:b; panel-resized a 55; panel-resized b 45',
		'key-pressed/inert-handle': 'resolved/idle | a50 b50 | ignored | ',
		'cycle-key-pressed': 'resolved/idle | a50 b50 | consumed | focus-handle h2',
		'cycle-key-pressed/disabled': 'resolved/idle | a50 b50 | ignored | ',
		'handle-double-clicked': 'resolved/idle | a50 b50 | ignored | ',
		'handle-double-clicked/default-size':
			'resolved/idle | a30 b70 | ignored | report-layout 30,70; complete-layout 30,70; save-layout spartan-resizable:g:a:b; panel-resized a 30; panel-resized b 70',
		'program-layout':
			'resolved/idle | a60 b40 | ignored | report-layout 60,40; complete-layout 60,40; save-layout spartan-resizable:g:a:b; panel-resized a 60; panel-resized b 40',
		'program-resize':
			'resolved/idle | a70 b30 | ignored | report-layout 70,30; complete-layout 70,30; save-layout spartan-resizable:g:a:b; panel-resized a 70; panel-resized b 30',
		'program-collapse': 'resolved/idle | a50 b50 | ignored | ',
		'program-expand': 'resolved/idle | a50 b50 | ignored | ',
	},
	'resolved/hovering': {
		measured: 'resolved/hovering | a50 b50 | ignored | ',
		'measured/zero': 'resolved/hovering | a50 b50 | ignored | ',
		'panel-added':
			'resolved/hovering | a33.33 b33.33 c33.33 | ignored | report-layout 33.33,33.33,33.33; complete-layout 33.33,33.33,33.33; save-layout spartan-resizable:g:a:b:c; panel-resized a 33.33; panel-resized b 33.33; panel-resized c 33.33',
		'panel-added/awaiting-others': 'resolved/hovering | a50 b50 | ignored | ',
		'panel-removed':
			'resolved/idle | a100 | ignored | report-layout 100; complete-layout 100; save-layout spartan-resizable:g:a; panel-resized a 100',
		'panel-removed/awaiting-others': 'resolved/idle | a50 b50 | ignored | ',
		'panel-input-changed':
			'resolved/hovering | a70 b30 | ignored | report-layout 70,30; complete-layout 70,30; save-layout spartan-resizable:g:a:b; panel-resized a 70; panel-resized b 30',
		'layout-input-changed':
			'resolved/hovering | a30 b70 | ignored | report-layout 30,70; complete-layout 30,70; save-layout spartan-resizable:g:a:b; panel-resized a 30; panel-resized b 70',
		'layout-input-changed/wrong-length': 'resolved/hovering | a50 b50 | ignored | ',
		destroyed: 'destroyed | - | ignored | ',
		'pointer-moved': 'resolved/hovering | a50 b50 | ignored | ',
		'pointer-moved/no-region': 'resolved/idle | a50 b50 | ignored | ',
		'pointer-left': 'resolved/idle | a50 b50 | ignored | ',
		'pointer-pressed': 'resolved/dragging | a50 b50 | consumed | capture-pointer 1; focus-handle h; drag-started',
		'pointer-pressed/secondary-button': 'resolved/hovering | a50 b50 | ignored | ',
		'pointer-pressed/inert-handle': 'resolved/hovering | a50 b50 | ignored | ',
		'pointer-pressed/no-region': 'resolved/hovering | a50 b50 | ignored | ',
		'pointer-released': 'resolved/hovering | a50 b50 | ignored | ',
		'pointer-released/no-region': 'resolved/hovering | a50 b50 | ignored | ',
		'pointer-cancelled': 'resolved/hovering | a50 b50 | ignored | ',
		'pointer-capture-lost': 'resolved/hovering | a50 b50 | ignored | ',
		'key-pressed':
			'resolved/hovering | a55 b45 | consumed | report-layout 55,45; complete-layout 55,45; save-layout spartan-resizable:g:a:b; panel-resized a 55; panel-resized b 45',
		'key-pressed/inert-handle': 'resolved/hovering | a50 b50 | ignored | ',
		'cycle-key-pressed': 'resolved/hovering | a50 b50 | consumed | focus-handle h2',
		'cycle-key-pressed/disabled': 'resolved/hovering | a50 b50 | ignored | ',
		'handle-double-clicked': 'resolved/hovering | a50 b50 | ignored | ',
		'handle-double-clicked/default-size':
			'resolved/hovering | a30 b70 | ignored | report-layout 30,70; complete-layout 30,70; save-layout spartan-resizable:g:a:b; panel-resized a 30; panel-resized b 70',
		'program-layout':
			'resolved/hovering | a60 b40 | ignored | report-layout 60,40; complete-layout 60,40; save-layout spartan-resizable:g:a:b; panel-resized a 60; panel-resized b 40',
		'program-resize':
			'resolved/hovering | a70 b30 | ignored | report-layout 70,30; complete-layout 70,30; save-layout spartan-resizable:g:a:b; panel-resized a 70; panel-resized b 30',
		'program-collapse': 'resolved/hovering | a50 b50 | ignored | ',
		'program-expand': 'resolved/hovering | a50 b50 | ignored | ',
	},
	'resolved/dragging': {
		measured: 'resolved/dragging | a60 b40 | ignored | ',
		'measured/zero': 'resolved/dragging | a60 b40 | ignored | ',
		'panel-added':
			'resolved/dragging | a40 b26.67 c33.33 | ignored | report-layout 40,26.67,33.33; panel-resized a 40; panel-resized b 26.67; panel-resized c 33.33',
		'panel-added/awaiting-others': 'resolved/dragging | a60 b40 | ignored | ',
		'panel-removed':
			'resolved/idle | a100 | ignored | release-pointer 1; drag-ended; report-layout 100; complete-layout 100; save-layout spartan-resizable:g:a; panel-resized a 100',
		'panel-removed/awaiting-others': 'resolved/idle | a60 b40 | ignored | release-pointer 1; drag-ended',
		'panel-input-changed':
			'resolved/dragging | a70 b30 | ignored | report-layout 70,30; panel-resized a 70; panel-resized b 30',
		'layout-input-changed':
			'resolved/dragging | a30 b70 | ignored | report-layout 30,70; panel-resized a 30; panel-resized b 70',
		'layout-input-changed/wrong-length': 'resolved/dragging | a60 b40 | ignored | ',
		destroyed: 'destroyed | - | ignored | ',
		'pointer-moved': 'resolved/dragging | a60 b40 | ignored | ',
		'pointer-moved/no-region': 'resolved/dragging | a60 b40 | ignored | ',
		'pointer-left': 'resolved/dragging | a60 b40 | ignored | ',
		'pointer-pressed': 'resolved/dragging | a60 b40 | ignored | ',
		'pointer-pressed/secondary-button': 'resolved/dragging | a60 b40 | ignored | ',
		'pointer-pressed/inert-handle': 'resolved/dragging | a60 b40 | ignored | ',
		'pointer-pressed/no-region': 'resolved/dragging | a60 b40 | ignored | ',
		'pointer-released':
			'resolved/hovering | a60 b40 | consumed | release-pointer 1; drag-ended; complete-layout 60,40; save-layout spartan-resizable:g:a:b',
		'pointer-released/no-region':
			'resolved/idle | a60 b40 | consumed | release-pointer 1; drag-ended; complete-layout 60,40; save-layout spartan-resizable:g:a:b',
		'pointer-cancelled':
			'resolved/idle | a60 b40 | ignored | drag-ended; complete-layout 60,40; save-layout spartan-resizable:g:a:b',
		'pointer-capture-lost':
			'resolved/idle | a60 b40 | ignored | drag-ended; complete-layout 60,40; save-layout spartan-resizable:g:a:b',
		'key-pressed':
			'resolved/dragging | a65 b35 | consumed | report-layout 65,35; panel-resized a 65; panel-resized b 35',
		'key-pressed/inert-handle': 'resolved/dragging | a60 b40 | ignored | ',
		'cycle-key-pressed': 'resolved/dragging | a60 b40 | consumed | focus-handle h2',
		'cycle-key-pressed/disabled': 'resolved/dragging | a60 b40 | ignored | ',
		'handle-double-clicked': 'resolved/dragging | a60 b40 | ignored | ',
		'handle-double-clicked/default-size':
			'resolved/dragging | a30 b70 | ignored | report-layout 30,70; panel-resized a 30; panel-resized b 70',
		'program-layout': 'resolved/dragging | a60 b40 | ignored | ',
		'program-resize':
			'resolved/dragging | a70 b30 | ignored | report-layout 70,30; panel-resized a 70; panel-resized b 30',
		'program-collapse': 'resolved/dragging | a60 b40 | ignored | ',
		'program-expand': 'resolved/dragging | a60 b40 | ignored | ',
	},
	destroyed: {
		measured: 'destroyed | - | ignored | ',
		'measured/zero': 'destroyed | - | ignored | ',
		'panel-added': 'destroyed | - | ignored | ',
		'panel-added/awaiting-others': 'destroyed | - | ignored | ',
		'panel-removed': 'destroyed | - | ignored | ',
		'panel-removed/awaiting-others': 'destroyed | - | ignored | ',
		'panel-input-changed': 'destroyed | - | ignored | ',
		'layout-input-changed': 'destroyed | - | ignored | ',
		'layout-input-changed/wrong-length': 'destroyed | - | ignored | ',
		destroyed: 'destroyed | - | ignored | ',
		'pointer-moved': 'destroyed | - | ignored | ',
		'pointer-moved/no-region': 'destroyed | - | ignored | ',
		'pointer-left': 'destroyed | - | ignored | ',
		'pointer-pressed': 'destroyed | - | ignored | ',
		'pointer-pressed/secondary-button': 'destroyed | - | ignored | ',
		'pointer-pressed/inert-handle': 'destroyed | - | ignored | ',
		'pointer-pressed/no-region': 'destroyed | - | ignored | ',
		'pointer-released': 'destroyed | - | ignored | ',
		'pointer-released/no-region': 'destroyed | - | ignored | ',
		'pointer-cancelled': 'destroyed | - | ignored | ',
		'pointer-capture-lost': 'destroyed | - | ignored | ',
		'key-pressed': 'destroyed | - | ignored | ',
		'key-pressed/inert-handle': 'destroyed | - | ignored | ',
		'cycle-key-pressed': 'destroyed | - | ignored | ',
		'cycle-key-pressed/disabled': 'destroyed | - | ignored | ',
		'handle-double-clicked': 'destroyed | - | ignored | ',
		'handle-double-clicked/default-size': 'destroyed | - | ignored | ',
		'program-layout': 'destroyed | - | ignored | ',
		'program-resize': 'destroyed | - | ignored | ',
		'program-collapse': 'destroyed | - | ignored | ',
		'program-expand': 'destroyed | - | ignored | ',
	},
};

function declared(modelSource: string, union: string, discriminant: string): string[] {
	const typed = modelSource.indexOf(`export type ${union}`);
	const start = typed === -1 ? modelSource.indexOf(`export interface ${union}`) : typed;
	if (start === -1) throw new Error(`${union} is not declared in brn-resizable-model.ts`);
	const end = modelSource.indexOf('\n\n', start);
	const block = modelSource.slice(start, end === -1 ? undefined : end);
	const found = [...block.matchAll(new RegExp(`\\b${discriminant}: '([^']+)'`, 'g'))].map((match) => match[1] ?? '');
	return [...new Set(found)].sort();
}

function typeOf(column: string): string {
	return column.split('/')[0] ?? column;
}

describe('resizable transition table', () => {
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
		let layoutKinds: string[] = [];
		let interactionKinds: string[] = [];
		let eventTypes: string[] = [];

		it('reads the declared kinds and event types', async () => {
			const source = await commands.readFile('resizable-next/src/lib/model/brn-resizable-model.ts');
			stateKinds = declared(source, 'BrnResizableState', 'kind').concat(declared(source, 'BrnResizableLive', 'kind'));
			layoutKinds = declared(source, 'BrnLayoutState', 'kind');
			interactionKinds = declared(source, 'BrnResizableInteraction', 'kind');
			eventTypes = declared(source, 'BrnResizableEvent', 'type');
			expect(eventTypes.length).toBeGreaterThan(0);
		});

		it('has a row for every state kind, every layout kind and every interaction kind', () => {
			const rows = Object.keys(table);
			expect([...new Set(stateKinds)].sort()).toEqual(['destroyed', 'live']);
			expect(rows).toContain('destroyed');
			expect([...new Set(rows.filter((row) => row !== 'destroyed').map((row) => row.split('/')[0]))].sort()).toEqual(
				layoutKinds,
			);
			expect([...new Set(rows.filter((row) => row !== 'destroyed').map((row) => row.split('/')[1]))].sort()).toEqual(
				interactionKinds,
			);
		});

		it('has a representative state of the right kind for every row', () => {
			expect(Object.entries(starts).map(([row, state]) => [row, rowOf(state)])).toEqual(
				Object.keys(starts).map((row) => [row, row]),
			);
		});

		it('has a column for every event type, and every row has every column', () => {
			expect([...new Set(Object.keys(columns).map(typeOf))].sort()).toEqual(eventTypes);
			expect(Object.entries(columns).map(([column, sent]) => [column, sent.event.type])).toEqual(
				Object.keys(columns).map((column) => [column, typeOf(column)]),
			);
			for (const row of Object.keys(table) as Row[]) expect(Object.keys(table[row])).toEqual(Object.keys(columns));
		});
	});
});

describe('layout-input-changed', () => {
	const panels = constraints([{ panelId: 'a' }, { panelId: 'b' }]);
	const context = testContext(panels);

	test('adopts the input while dragging and the drag goes on from where it started, as setLayout does upstream', () => {
		const dragging = starts['resolved/dragging'];
		const adopted = nextBrnResizableState(dragging, { type: 'layout-input-changed', value: [30, 70] }, context);
		expect(brnCurrentLayout(adopted.state)).toEqual({ a: 30, b: 70 });
		const moved = nextBrnResizableState(
			adopted.state,
			{ type: 'pointer-moved', pointerId: 1, position: brnPx(700), region: REGION },
			context,
		);
		expect(brnCurrentLayout(moved.state)).toEqual({ a: 70, b: 30 });
	});

	test('a later resolution keeps the adopted input, without re-reading it', () => {
		const idle: BrnResizableState<string, string> = starts['resolved/idle'];
		const adopted = nextBrnResizableState(idle, { type: 'layout-input-changed', value: [20, 80] }, context);
		const measured = nextBrnResizableState(adopted.state, { type: 'measured', groupSize: brnPx(900) }, context);
		expect(brnCurrentLayout(measured.state)).toEqual({ a: 20, b: 80 });
	});
});
