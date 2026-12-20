import { beforeAll, describe, expect, it } from 'vitest';
import { commands } from 'vitest/browser';
import { type Column, columns, outcome, type Row } from './brn-overlay-press-table-fixture.test';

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
		'overlay-registered': 'idle seen=- ignore=- pages=a:p |  | ',
		'overlay-registered/unseen': 'idle seen=- ignore=- pages=c:p |  | ',
		'touch-started': 'idle seen=- ignore=- touch=u(ab) |  | ',
		'touch-started/two-fingers': 'idle seen=- ignore=- |  | ',
		'touch-moved': 'idle seen=- ignore=- |  | ',
		'touch-moved/far': 'idle seen=- ignore=- |  | ',
		'touch-moved/two-fingers': 'idle seen=- ignore=- |  | ',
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
		'overlay-registered': 'idle seen=- ignore=- pages=a:p |  | ',
		'overlay-registered/unseen': 'idle seen=a ignore=- pages=c:p |  | ',
		'touch-started': 'idle seen=a ignore=- touch=u(ab) |  | ',
		'touch-started/two-fingers': 'idle seen=a ignore=- |  | ',
		'touch-moved': 'idle seen=a ignore=- |  | ',
		'touch-moved/far': 'idle seen=a ignore=- |  | ',
		'touch-moved/two-fingers': 'idle seen=a ignore=- |  | ',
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
		'overlay-registered': 'idle seen=b ignore=b:press-end pages=a:p |  | ',
		'overlay-registered/unseen': 'idle seen=ab ignore=a:click,b:press-end pages=c:p |  | ',
		'touch-started': 'idle seen=ab ignore=a:click,b:press-end touch=u(ab) |  | ',
		'touch-started/two-fingers': 'idle seen=ab ignore=a:click,b:press-end |  | ',
		'touch-moved': 'idle seen=ab ignore=a:click,b:press-end |  | ',
		'touch-moved/far': 'idle seen=ab ignore=a:click,b:press-end |  | ',
		'touch-moved/two-fingers': 'idle seen=ab ignore=a:click,b:press-end |  | ',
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
		'overlay-registered': 'down(x,inside=-) seen=- ignore=- pages=a:p |  | ',
		'overlay-registered/unseen': 'down(x,inside=-) seen=a ignore=- pages=c:p |  | ',
		'touch-started': 'down(x,inside=-) seen=a ignore=- touch=u(ab) |  | ',
		'touch-started/two-fingers': 'down(x,inside=-) seen=a ignore=- |  | ',
		'touch-moved': 'down(x,inside=-) seen=a ignore=- |  | ',
		'touch-moved/far': 'down(x,inside=-) seen=a ignore=- |  | ',
		'touch-moved/two-fingers': 'down(x,inside=-) seen=a ignore=- |  | ',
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
		'overlay-registered': 'down(x,inside=a) seen=- ignore=- pages=a:p |  | ',
		'overlay-registered/unseen': 'down(x,inside=a) seen=a ignore=- pages=c:p |  | ',
		'touch-started': 'down(x,inside=a) seen=a ignore=- touch=u(ab) |  | ',
		'touch-started/two-fingers': 'down(x,inside=a) seen=a ignore=- |  | ',
		'touch-moved': 'down(x,inside=a) seen=a ignore=- |  | ',
		'touch-moved/far': 'down(x,inside=a) seen=a ignore=- |  | ',
		'touch-moved/two-fingers': 'down(x,inside=a) seen=a ignore=- |  | ',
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
		'overlay-registered': 'released(x,within=-) seen=- ignore=- pages=a:p |  | ',
		'overlay-registered/unseen': 'released(x,within=-) seen=a ignore=- pages=c:p |  | ',
		'touch-started': 'released(x,within=-) seen=a ignore=- touch=u(ab) |  | ',
		'touch-started/two-fingers': 'released(x,within=-) seen=a ignore=- |  | ',
		'touch-moved': 'released(x,within=-) seen=a ignore=- |  | ',
		'touch-moved/far': 'released(x,within=-) seen=a ignore=- |  | ',
		'touch-moved/two-fingers': 'released(x,within=-) seen=a ignore=- |  | ',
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
		'overlay-registered': 'released(x,within=a) seen=- ignore=- pages=a:p |  | ',
		'overlay-registered/unseen': 'released(x,within=a) seen=a ignore=- pages=c:p |  | ',
		'touch-started': 'released(x,within=a) seen=a ignore=- touch=u(ab) |  | ',
		'touch-started/two-fingers': 'released(x,within=a) seen=a ignore=- |  | ',
		'touch-moved': 'released(x,within=a) seen=a ignore=- |  | ',
		'touch-moved/far': 'released(x,within=a) seen=a ignore=- |  | ',
		'touch-moved/two-fingers': 'released(x,within=a) seen=a ignore=- |  | ',
		'tree-emptied': 'idle seen=- ignore=- | cancel-timer(press-end) | ',
	},
	'idle/paged': {
		'pointer-down': 'down(y,inside=-) seen=ab ignore=- pages=a:m,b:mn | cancel-timer(press-end) | ',
		'pointer-down/inside': 'down(y,inside=a) seen=ab ignore=- pages=a:m,b:mn | cancel-timer(press-end) | ',
		'pointer-down/other': 'idle seen=a ignore=- pages=a:m,b:mn | cancel-timer(press-end) | ',
		'pointer-up': 'idle seen=a ignore=- pages=a:m,b:mn |  | ',
		'pointer-up/within': 'idle seen=a ignore=- pages=a:m,b:mn |  | ',
		'pointer-up/prevented': 'idle seen=a ignore=- pages=a:m,b:mn |  | ',
		'pointer-cancel': 'canceled seen=- ignore=- pages=a:m,b:mn | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-cancel/prevented':
			'canceled seen=- ignore=- pages=a:m,b:mn | cancel-timer(press-end), start-timer(press-end,0) | ',
		click: 'idle seen=a ignore=- pages=a:m,b:mn |  | closes(ab)',
		'click/inside': 'idle seen=a ignore=- pages=a:m,b:mn |  | closes(-)',
		'press-end-elapsed': 'idle seen=a ignore=- pages=a:m,b:mn |  | ',
		'overlay-registered': 'idle seen=- ignore=- pages=b:mn,a:p |  | ',
		'overlay-registered/unseen': 'idle seen=a ignore=- pages=a:m,b:mn,c:p |  | ',
		'touch-started': 'idle seen=a ignore=- pages=a:m,b:mn touch=u(ab) |  | ',
		'touch-started/two-fingers': 'idle seen=a ignore=- pages=a:m,b:mn |  | ',
		'touch-moved': 'idle seen=a ignore=- pages=a:m,b:mn |  | ',
		'touch-moved/far': 'idle seen=a ignore=- pages=a:m,b:mn |  | ',
		'touch-moved/two-fingers': 'idle seen=a ignore=- pages=a:m,b:mn |  | ',
		'tree-emptied': 'idle seen=- ignore=- | cancel-timer(press-end) | ',
	},
	'idle/touching': {
		'pointer-down': 'down(y,inside=-) seen=ab ignore=- touch=t(a) | cancel-timer(press-end) | ',
		'pointer-down/inside': 'down(y,inside=a) seen=ab ignore=- touch=t(a) | cancel-timer(press-end) | ',
		'pointer-down/other': 'idle seen=- ignore=- touch=t(a) | cancel-timer(press-end) | ',
		'pointer-up': 'idle seen=- ignore=- touch=t(a) |  | ',
		'pointer-up/within': 'idle seen=- ignore=- touch=t(a) |  | ',
		'pointer-up/prevented': 'idle seen=- ignore=- touch=t(a) |  | ',
		'pointer-cancel': 'canceled seen=- ignore=- touch=t(a) | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-cancel/prevented':
			'canceled seen=- ignore=- touch=t(a) | cancel-timer(press-end), start-timer(press-end,0) | ',
		click: 'idle seen=- ignore=- touch=t(a) |  | closes(ab)',
		'click/inside': 'idle seen=- ignore=- touch=t(a) |  | closes(-)',
		'press-end-elapsed': 'idle seen=- ignore=- touch=t(a) |  | ',
		'overlay-registered': 'idle seen=- ignore=- pages=a:p touch=t(a) |  | ',
		'overlay-registered/unseen': 'idle seen=- ignore=- pages=c:p touch=t(a) |  | ',
		'touch-started': 'idle seen=- ignore=- touch=u(ab) |  | ',
		'touch-started/two-fingers': 'idle seen=- ignore=- |  | ',
		'touch-moved': 'idle seen=- ignore=- touch=t(a) |  | ',
		'touch-moved/far': 'idle seen=- ignore=- |  | dragged(t)',
		'touch-moved/two-fingers': 'idle seen=- ignore=- |  | ',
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
		'overlay-registered': 'canceled seen=- ignore=- pages=a:p |  | ',
		'overlay-registered/unseen': 'canceled seen=- ignore=- pages=c:p |  | ',
		'touch-started': 'canceled seen=- ignore=- touch=u(ab) |  | ',
		'touch-started/two-fingers': 'canceled seen=- ignore=- |  | ',
		'touch-moved': 'canceled seen=- ignore=- |  | ',
		'touch-moved/far': 'canceled seen=- ignore=- |  | ',
		'touch-moved/two-fingers': 'canceled seen=- ignore=- |  | ',
		'tree-emptied': 'idle seen=- ignore=- | cancel-timer(press-end) | ',
	},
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

	it('has a touching row for the started touch kind declared in BrnOverlayTouch', async () => {
		const touchSource = await commands.readFile('popover-next/src/lib/model/brn-overlay-touch.ts');
		expect(declared(touchSource, 'BrnOverlayTouch', 'kind')).toEqual(['none', 'started']);
		expect(Object.keys(table)).toContain('idle/touching');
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
