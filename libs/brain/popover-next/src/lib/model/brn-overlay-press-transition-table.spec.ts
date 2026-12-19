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
		'overlay-registered': 'idle seen=- ignore=- |  | ',
		'overlay-registered/unseen': 'idle seen=- ignore=- |  | ',
		'nodes-added': 'idle seen=- ignore=- added=n(a) |  | ',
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
		'nodes-added': 'idle seen=a ignore=- added=n(a) |  | ',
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
		'nodes-added': 'idle seen=ab ignore=a:click,b:press-end added=n(a) |  | ',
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
		'nodes-added': 'down(x,inside=-) seen=a ignore=- added=n(a) |  | ',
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
		'nodes-added': 'down(x,inside=a) seen=a ignore=- added=n(a) |  | ',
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
		'nodes-added': 'released(x,within=-) seen=a ignore=- added=n(a) |  | ',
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
		'nodes-added': 'released(x,within=a) seen=a ignore=- added=n(a) |  | ',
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
		'nodes-added': 'canceled seen=- ignore=- added=n(a) |  | ',
		'tree-emptied': 'idle seen=- ignore=- | cancel-timer(press-end) | ',
	},
	'idle/added': {
		'pointer-down': 'down(y,inside=-) seen=ab ignore=- added=m(ab) | cancel-timer(press-end) | ',
		'pointer-down/inside': 'down(y,inside=a) seen=ab ignore=- added=m(ab) | cancel-timer(press-end) | ',
		'pointer-down/other': 'idle seen=a ignore=- added=m(ab) | cancel-timer(press-end) | ',
		'pointer-up': 'idle seen=a ignore=- added=m(ab) |  | ',
		'pointer-up/within': 'idle seen=a ignore=- added=m(ab) |  | ',
		'pointer-up/prevented': 'idle seen=a ignore=- added=m(ab) |  | ',
		'pointer-cancel': 'canceled seen=- ignore=- added=m(ab) | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-cancel/prevented':
			'canceled seen=- ignore=- added=m(ab) | cancel-timer(press-end), start-timer(press-end,0) | ',
		click: 'idle seen=a ignore=- added=m(ab) |  | closes(ab)',
		'click/inside': 'idle seen=a ignore=- added=m(ab) |  | closes(-)',
		'press-end-elapsed': 'idle seen=a ignore=- added=m(ab) |  | ',
		'overlay-registered': 'idle seen=- ignore=- added=m(b) |  | ',
		'overlay-registered/unseen': 'idle seen=a ignore=- added=m(ab) |  | ',
		'nodes-added': 'idle seen=a ignore=- added=m(ab),n(a) |  | ',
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
