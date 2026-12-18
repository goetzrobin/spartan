import { describe, expect, it } from 'vitest';
import type { BrnToastEventType } from './brn-toast-model';
import { type ColumnName, columns, outcomeOf, type Row, rows } from './brn-toast-table-fixture.test';

const table: Record<Row, Record<ColumnName, string>> = {
	empty: {
		'toast-added': 'live[] b:starting:run#1:3000:0:u0 | [start#1:3000]',
		'toast-added/same-id': 'live[] a:starting:-:0:u0 | []',
		'toast-updated': 'live[] none | []',
		'toast-closed': 'live[] none | []',
		'toast-closed/all': 'live[] none | [focus:all]',
		'promise-settled': 'live[] none | []',
		'enter-finished': 'live[] none | []',
		'exit-finished': 'live[] none | []',
		'toast-measured': 'live[] none | []',
		'viewport-pointer-entered': 'live[H] none | []',
		'viewport-pointer-left': 'live[] none | []',
		'viewport-focus-entered': 'live[F] none | []',
		'viewport-focus-left': 'live[] none | []',
		'window-blurred': 'live[B] none | []',
		'window-focused': 'live[] none | []',
		'outside-touched': 'live[] none | []',
		'timer-elapsed': 'live[] none | []',
		destroyed: 'destroyed | []',
	},
	running: {
		'toast-added': 'live[] b:starting:run#2:3000:0:u0 a:starting:run#1:5000:0:u0 | [start#2:3000]',
		'toast-added/same-id': 'live[] a:starting:run#2:5000:0:u1 | [cancel#1, start#2:5000]',
		'toast-updated': 'live[] a:starting:run#1:5000:0:u1 | []',
		'toast-closed': 'live[] a:ending:-:0:u0 | [cancel#1, focus:a]',
		'toast-closed/all': 'live[] a:ending:-:0:u0 | [cancel#1, focus:all]',
		'promise-settled': 'live[] a:starting:-:0:u1 | [cancel#1]',
		'enter-finished': 'live[] a:open:run#1:5000:0:u0 | []',
		'exit-finished': 'live[] none | []',
		'toast-measured': 'live[] a:starting:run#1:5000:48:u0 | []',
		'viewport-pointer-entered': 'live[H] a:starting:stop:4000:0:u0 | [cancel#1]',
		'viewport-pointer-left': 'live[] a:starting:run#1:5000:0:u0 | []',
		'viewport-focus-entered': 'live[F] a:starting:stop:4000:0:u0 | [cancel#1]',
		'viewport-focus-left': 'live[] a:starting:run#1:5000:0:u0 | []',
		'window-blurred': 'live[B] a:starting:stop:4000:0:u0 | [cancel#1]',
		'window-focused': 'live[] a:starting:run#1:5000:0:u0 | []',
		'outside-touched': 'live[] a:starting:run#1:5000:0:u0 | []',
		'timer-elapsed': 'live[] a:ending:-:0:u0 | [focus:a]',
		destroyed: 'destroyed | [cancel#1]',
	},
	paused: {
		'toast-added': 'live[H] b:starting:stop:3000:0:u0 a:starting:stop:4600:0:u0 | []',
		'toast-added/same-id': 'live[H] a:starting:stop:5000:0:u1 | []',
		'toast-updated': 'live[H] a:starting:stop:4600:0:u1 | []',
		'toast-closed': 'live[] a:ending:-:0:u0 | [focus:a]',
		'toast-closed/all': 'live[] a:ending:-:0:u0 | [focus:all]',
		'promise-settled': 'live[H] a:starting:-:0:u1 | []',
		'enter-finished': 'live[H] a:open:stop:4600:0:u0 | []',
		'exit-finished': 'live[] none | []',
		'toast-measured': 'live[H] a:starting:stop:4600:48:u0 | []',
		'viewport-pointer-entered': 'live[H] a:starting:stop:4600:0:u0 | []',
		'viewport-pointer-left': 'live[] a:starting:run#2:4600:0:u0 | [start#2:4600]',
		'viewport-focus-entered': 'live[HF] a:starting:stop:4600:0:u0 | []',
		'viewport-focus-left': 'live[H] a:starting:stop:4600:0:u0 | []',
		'window-blurred': 'live[HB] a:starting:stop:4600:0:u0 | []',
		'window-focused': 'live[H] a:starting:stop:4600:0:u0 | []',
		'outside-touched': 'live[] a:starting:run#2:4600:0:u0 | [start#2:4600]',
		'timer-elapsed': 'live[H] a:starting:stop:4600:0:u0 | []',
		destroyed: 'destroyed | []',
	},
	ending: {
		'toast-added': 'live[] b:starting:run#2:3000:0:u0 a:ending:-:0:u0 | [start#2:3000]',
		'toast-added/same-id': 'live[] a:starting:-:0:u0 | []',
		'toast-updated': 'live[] a:ending:-:0:u0 | []',
		'toast-closed': 'live[] a:ending:-:0:u0 | [focus:a]',
		'toast-closed/all': 'live[] a:ending:-:0:u0 | [focus:all]',
		'promise-settled': 'live[] a:ending:-:0:u0 | []',
		'enter-finished': 'live[] a:ending:-:0:u0 | []',
		'exit-finished': 'live[] none | []',
		'toast-measured': 'live[] a:ending:-:0:u0 | []',
		'viewport-pointer-entered': 'live[H] a:ending:-:0:u0 | []',
		'viewport-pointer-left': 'live[] a:ending:-:0:u0 | []',
		'viewport-focus-entered': 'live[F] a:ending:-:0:u0 | []',
		'viewport-focus-left': 'live[] a:ending:-:0:u0 | []',
		'window-blurred': 'live[B] a:ending:-:0:u0 | []',
		'window-focused': 'live[] a:ending:-:0:u0 | []',
		'outside-touched': 'live[] a:ending:-:0:u0 | []',
		'timer-elapsed': 'live[] a:ending:-:0:u0 | []',
		destroyed: 'destroyed | []',
	},
	destroyed: {
		'toast-added': 'destroyed | []',
		'toast-added/same-id': 'destroyed | []',
		'toast-updated': 'destroyed | []',
		'toast-closed': 'destroyed | []',
		'toast-closed/all': 'destroyed | []',
		'promise-settled': 'destroyed | []',
		'enter-finished': 'destroyed | []',
		'exit-finished': 'destroyed | []',
		'toast-measured': 'destroyed | []',
		'viewport-pointer-entered': 'destroyed | []',
		'viewport-pointer-left': 'destroyed | []',
		'viewport-focus-entered': 'destroyed | []',
		'viewport-focus-left': 'destroyed | []',
		'window-blurred': 'destroyed | []',
		'window-focused': 'destroyed | []',
		'outside-touched': 'destroyed | []',
		'timer-elapsed': 'destroyed | []',
		destroyed: 'destroyed | []',
	},
};

const everyEventType: Record<BrnToastEventType, true> = {
	'toast-added': true,
	'toast-updated': true,
	'toast-closed': true,
	'promise-settled': true,
	'enter-finished': true,
	'exit-finished': true,
	'toast-measured': true,
	'viewport-pointer-entered': true,
	'viewport-pointer-left': true,
	'viewport-focus-entered': true,
	'viewport-focus-left': true,
	'window-blurred': true,
	'window-focused': true,
	'outside-touched': true,
	'timer-elapsed': true,
	destroyed: true,
};

describe('BrnToast transition table', () => {
	it('has a column for every event type and a row for every state kind', () => {
		const covered = new Set(Object.values(columns).map((event) => event.type));
		expect([...covered].sort()).toEqual(Object.keys(everyEventType).sort());
		const kinds = new Set(Object.values(rows).map((row) => row().kind));
		expect([...kinds].sort()).toEqual(['destroyed', 'live']);
	});

	for (const row of Object.keys(table) as Row[]) {
		for (const column of Object.keys(table[row]) as ColumnName[]) {
			it(`${row} x ${column}`, () => {
				expect(outcomeOf(row, column)).toBe(table[row][column]);
			});
		}
	}
});
