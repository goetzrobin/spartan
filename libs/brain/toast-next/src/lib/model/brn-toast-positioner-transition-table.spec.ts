import { describe, expect, it } from 'vitest';
import { brnToastPositionerUpdate } from './brn-toast-positioner';
import {
	anchoring,
	describePositioner,
	placement,
	props,
	runPositioner,
	type TestPositionerEvent,
	type TestPositionerState,
} from './brn-toast-positioner-fixture.test';

const rendered: TestPositionerEvent = { type: 'rendered' };

const rows = {
	unrendered: () => runPositioner([props(anchoring('a'))]).state,
	idle: () => runPositioner([rendered]).state,
	following: () => runPositioner([props(anchoring('a')), rendered]).state,
	placed: () =>
		runPositioner([
			props(anchoring('a')),
			{ type: 'arrow-attached', arrow: 'x' },
			rendered,
			{ type: 'placed', token: 1, placement: placement('bottom') },
		]).state,
	destroyed: () => runPositioner([props(anchoring('a')), rendered, { type: 'destroyed' }]).state,
} satisfies Record<string, () => TestPositionerState>;

const columns = {
	'props-changed/same': props(anchoring('a')),
	'props-changed/other': props(anchoring('b')),
	'props-changed/none': props(null),
	rendered,
	'arrow-attached': { type: 'arrow-attached', arrow: 'x' },
	'arrow-detached': { type: 'arrow-detached', arrow: 'x' },
	'arrow-detached/other': { type: 'arrow-detached', arrow: 'y' },
	placed: { type: 'placed', token: 1, placement: placement('left', 'end') },
	'placed/stale': { type: 'placed', token: 9, placement: placement('left', 'end') },
	destroyed: { type: 'destroyed' },
} satisfies Record<string, TestPositionerEvent>;

type Row = keyof typeof rows;
type Column = keyof typeof columns;

const destroyedRow: Record<Column, string> = {
	'props-changed/same': 'destroyed:idle:- | []',
	'props-changed/other': 'destroyed:idle:- | []',
	'props-changed/none': 'destroyed:idle:- | []',
	rendered: 'destroyed:idle:- | []',
	'arrow-attached': 'destroyed:idle:- | []',
	'arrow-detached': 'destroyed:idle:- | []',
	'arrow-detached/other': 'destroyed:idle:- | []',
	placed: 'destroyed:idle:- | []',
	'placed/stale': 'destroyed:idle:- | []',
	destroyed: 'destroyed:idle:- | []',
};

const table: Record<Row, Record<Column, string>> = {
	unrendered: {
		'props-changed/same': 'unrendered:idle:- | []',
		'props-changed/other': 'unrendered:idle:- | []',
		'props-changed/none': 'unrendered:idle:- | []',
		rendered: 'rendered:following#1:a:- | [start-follow]',
		'arrow-attached': 'unrendered:idle:x | []',
		'arrow-detached': 'unrendered:idle:- | []',
		'arrow-detached/other': 'unrendered:idle:- | []',
		placed: 'unrendered:idle:- | []',
		'placed/stale': 'unrendered:idle:- | []',
		destroyed: 'destroyed:idle:- | []',
	},
	idle: {
		'props-changed/same': 'rendered:following#1:a:- | [start-follow]',
		'props-changed/other': 'rendered:following#1:b:- | [start-follow]',
		'props-changed/none': 'rendered:idle:- | []',
		rendered: 'rendered:idle:- | []',
		'arrow-attached': 'rendered:idle:x | []',
		'arrow-detached': 'rendered:idle:- | []',
		'arrow-detached/other': 'rendered:idle:- | []',
		placed: 'rendered:idle:- | []',
		'placed/stale': 'rendered:idle:- | []',
		destroyed: 'destroyed:idle:- | []',
	},
	following: {
		'props-changed/same': 'rendered:following#1:a:- | []',
		'props-changed/other': 'rendered:following#2:b:- | [stop-follow, start-follow]',
		'props-changed/none': 'rendered:idle:- | [stop-follow]',
		rendered: 'rendered:following#1:a:- | []',
		'arrow-attached': 'rendered:following#2:a:x | [stop-follow, start-follow]',
		'arrow-detached': 'rendered:following#1:a:- | []',
		'arrow-detached/other': 'rendered:following#1:a:- | []',
		placed: 'rendered:placed#1:a:left-end:- | []',
		'placed/stale': 'rendered:following#1:a:- | []',
		destroyed: 'destroyed:idle:- | [stop-follow]',
	},
	placed: {
		'props-changed/same': 'rendered:placed#1:a:bottom-center:x | []',
		'props-changed/other': 'rendered:following#2:b:x | [stop-follow, start-follow]',
		'props-changed/none': 'rendered:idle:x | [stop-follow]',
		rendered: 'rendered:placed#1:a:bottom-center:x | []',
		'arrow-attached': 'rendered:placed#1:a:bottom-center:x | []',
		'arrow-detached': 'rendered:following#2:a:- | [stop-follow, start-follow]',
		'arrow-detached/other': 'rendered:placed#1:a:bottom-center:x | []',
		placed: 'rendered:placed#1:a:left-end:x | []',
		'placed/stale': 'rendered:placed#1:a:bottom-center:x | []',
		destroyed: 'destroyed:idle:x | [stop-follow]',
	},
	destroyed: destroyedRow,
};

describe('BrnToast positioner transition table', () => {
	it('has a row for every stage and float kind and a column for every event type', () => {
		const situations = Object.values(rows).map((row) => `${row().stage}:${row().float.kind}`);
		expect([...new Set(situations)].sort()).toEqual([
			'destroyed:idle',
			'rendered:following',
			'rendered:idle',
			'rendered:placed',
			'unrendered:idle',
		]);
		expect([...new Set(Object.values(columns).map((event) => event.type))].sort()).toEqual([
			'arrow-attached',
			'arrow-detached',
			'destroyed',
			'placed',
			'props-changed',
			'rendered',
		]);
	});

	for (const row of Object.keys(table) as Row[]) {
		for (const column of Object.keys(table[row]) as Column[]) {
			it(`${row} x ${column}`, () => {
				const step = brnToastPositionerUpdate(rows[row](), columns[column]);
				expect(`${describePositioner(step.state)} | [${step.commands.map((command) => command.type).join(', ')}]`).toBe(
					table[row][column],
				);
			});
		}
	}
});
