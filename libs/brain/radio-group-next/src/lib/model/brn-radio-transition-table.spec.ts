import { describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import {
	radioColumns,
	radioOutcomeOf,
	radioStarts,
	type RadioColumn,
	type RadioRow,
} from './brn-radio-table-fixture.test';

const table: Record<RadioRow, Record<RadioColumn, string>> = {
	configuring: {
		'checked-initialised': 'checked | accepted | {"kind":"checked"} | []',
		'checked-initialised/unchecked': 'unchecked | accepted | {"kind":"unchecked"} | []',
		'checked-input-changed': 'checked | accepted | {"kind":"checked"} | []',
		'checked-input-changed/unchecked': 'unchecked | accepted | {"kind":"unchecked"} | []',
		'disabled-input-changed': 'configuring | accepted | {} | [{"type":"sync-tab-stop"}]',
		'indicator-attached': 'configuring | accepted | {"indicators":["ring"]} | []',
		'indicator-attached/known': 'configuring | accepted | {"indicators":["dot"]} | []',
		'indicator-detached': 'configuring | ignored | {} | []',
		'indicator-detached/unknown': 'configuring | ignored | {} | []',
		'presence-attached': 'configuring | accepted | {"presences":["other-slot"]} | []',
		'presence-attached/known': 'configuring | accepted | {"presences":["slot"]} | []',
		'presence-detached': 'configuring | ignored | {} | []',
		'presence-detached/unknown': 'configuring | ignored | {} | []',
		'wait-ended/frame': 'configuring | ignored | {} | []',
		'wait-ended/animations': 'configuring | ignored | {} | []',
		'wait-ended/stale': 'configuring | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'configuring/parts': {
		'checked-initialised': 'checked | accepted | {"kind":"checked"} | [{"type":"mount-indicator","presence":"slot"}]',
		'checked-initialised/unchecked': 'unchecked | accepted | {"kind":"unchecked"} | []',
		'checked-input-changed': 'checked | accepted | {"kind":"checked"} | [{"type":"mount-indicator","presence":"slot"}]',
		'checked-input-changed/unchecked': 'unchecked | accepted | {"kind":"unchecked"} | []',
		'disabled-input-changed': 'configuring | accepted | {} | [{"type":"sync-tab-stop"}]',
		'indicator-attached': 'configuring | accepted | {"indicators":["dot","ring"]} | []',
		'indicator-attached/known': 'configuring | ignored | {} | []',
		'indicator-detached': 'configuring | accepted | {"indicators":[]} | []',
		'indicator-detached/unknown': 'configuring | ignored | {} | []',
		'presence-attached': 'configuring | accepted | {"presences":["slot","other-slot"]} | []',
		'presence-attached/known': 'configuring | ignored | {} | []',
		'presence-detached': 'configuring | accepted | {"presences":[]} | []',
		'presence-detached/unknown': 'configuring | ignored | {} | []',
		'wait-ended/frame': 'configuring | ignored | {} | []',
		'wait-ended/animations': 'configuring | ignored | {} | []',
		'wait-ended/stale': 'configuring | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	unchecked: {
		'checked-initialised': 'unchecked | ignored | {} | []',
		'checked-initialised/unchecked': 'unchecked | ignored | {} | []',
		'checked-input-changed':
			'entering | accepted | {"change":4,"kind":"entering"} | [{"type":"mount-indicator","presence":"slot"},{"type":"await-frame","wait":{"kind":"frame","change":4}}]',
		'checked-input-changed/unchecked': 'unchecked | ignored | {} | []',
		'disabled-input-changed': 'unchecked | accepted | {} | [{"type":"sync-tab-stop"}]',
		'indicator-attached': 'unchecked | accepted | {"indicators":["dot","ring"]} | []',
		'indicator-attached/known': 'unchecked | ignored | {} | []',
		'indicator-detached': 'unchecked | accepted | {"indicators":[]} | []',
		'indicator-detached/unknown': 'unchecked | ignored | {} | []',
		'presence-attached': 'unchecked | accepted | {"presences":["slot","other-slot"]} | []',
		'presence-attached/known': 'unchecked | ignored | {} | []',
		'presence-detached': 'unchecked | accepted | {"presences":[]} | []',
		'presence-detached/unknown': 'unchecked | ignored | {} | []',
		'wait-ended/frame': 'unchecked | ignored | {} | []',
		'wait-ended/animations': 'unchecked | ignored | {} | []',
		'wait-ended/stale': 'unchecked | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	entering: {
		'checked-initialised': 'entering | ignored | {} | []',
		'checked-initialised/unchecked': 'entering | ignored | {} | []',
		'checked-input-changed': 'entering | ignored | {} | []',
		'checked-input-changed/unchecked':
			'leaving | accepted | {"change":4,"kind":"leaving"} | [{"type":"await-animations","wait":{"kind":"animations","change":4},"indicator":"dot"}]',
		'disabled-input-changed': 'entering | accepted | {} | [{"type":"sync-tab-stop"}]',
		'indicator-attached': 'entering | accepted | {"indicators":["dot","ring"]} | []',
		'indicator-attached/known': 'entering | ignored | {} | []',
		'indicator-detached': 'entering | accepted | {"indicators":[]} | []',
		'indicator-detached/unknown': 'entering | ignored | {} | []',
		'presence-attached':
			'entering | accepted | {"presences":["slot","other-slot"]} | [{"type":"mount-indicator","presence":"other-slot"}]',
		'presence-attached/known': 'entering | ignored | {} | []',
		'presence-detached': 'entering | accepted | {"presences":[]} | []',
		'presence-detached/unknown': 'entering | ignored | {} | []',
		'wait-ended/frame': 'checked | accepted | {"kind":"checked"} | []',
		'wait-ended/animations': 'entering | ignored | {} | []',
		'wait-ended/stale': 'entering | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	checked: {
		'checked-initialised': 'checked | ignored | {} | []',
		'checked-initialised/unchecked': 'checked | ignored | {} | []',
		'checked-input-changed': 'checked | ignored | {} | []',
		'checked-input-changed/unchecked':
			'leaving | accepted | {"change":4,"kind":"leaving"} | [{"type":"await-animations","wait":{"kind":"animations","change":4},"indicator":"dot"}]',
		'disabled-input-changed': 'checked | accepted | {} | [{"type":"sync-tab-stop"}]',
		'indicator-attached': 'checked | accepted | {"indicators":["dot","ring"]} | []',
		'indicator-attached/known': 'checked | ignored | {} | []',
		'indicator-detached': 'checked | accepted | {"indicators":[]} | []',
		'indicator-detached/unknown': 'checked | ignored | {} | []',
		'presence-attached':
			'checked | accepted | {"presences":["slot","other-slot"]} | [{"type":"mount-indicator","presence":"other-slot"}]',
		'presence-attached/known': 'checked | ignored | {} | []',
		'presence-detached': 'checked | accepted | {"presences":[]} | []',
		'presence-detached/unknown': 'checked | ignored | {} | []',
		'wait-ended/frame': 'checked | ignored | {} | []',
		'wait-ended/animations': 'checked | ignored | {} | []',
		'wait-ended/stale': 'checked | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'checked/bare': {
		'checked-initialised': 'checked | ignored | {} | []',
		'checked-initialised/unchecked': 'checked | ignored | {} | []',
		'checked-input-changed': 'checked | ignored | {} | []',
		'checked-input-changed/unchecked':
			'leaving | accepted | {"change":4,"kind":"leaving"} | [{"type":"await-animations","wait":{"kind":"animations","change":4},"indicator":null}]',
		'disabled-input-changed': 'checked | accepted | {} | [{"type":"sync-tab-stop"}]',
		'indicator-attached': 'checked | accepted | {"indicators":["ring"]} | []',
		'indicator-attached/known': 'checked | accepted | {"indicators":["dot"]} | []',
		'indicator-detached': 'checked | ignored | {} | []',
		'indicator-detached/unknown': 'checked | ignored | {} | []',
		'presence-attached':
			'checked | accepted | {"presences":["other-slot"]} | [{"type":"mount-indicator","presence":"other-slot"}]',
		'presence-attached/known':
			'checked | accepted | {"presences":["slot"]} | [{"type":"mount-indicator","presence":"slot"}]',
		'presence-detached': 'checked | ignored | {} | []',
		'presence-detached/unknown': 'checked | ignored | {} | []',
		'wait-ended/frame': 'checked | ignored | {} | []',
		'wait-ended/animations': 'checked | ignored | {} | []',
		'wait-ended/stale': 'checked | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	leaving: {
		'checked-initialised': 'leaving | ignored | {} | []',
		'checked-initialised/unchecked': 'leaving | ignored | {} | []',
		'checked-input-changed': 'checked | accepted | {"change":4,"kind":"checked"} | []',
		'checked-input-changed/unchecked': 'leaving | ignored | {} | []',
		'disabled-input-changed': 'leaving | accepted | {} | [{"type":"sync-tab-stop"}]',
		'indicator-attached': 'leaving | accepted | {"indicators":["dot","ring"]} | []',
		'indicator-attached/known': 'leaving | ignored | {} | []',
		'indicator-detached': 'leaving | accepted | {"indicators":[]} | []',
		'indicator-detached/unknown': 'leaving | ignored | {} | []',
		'presence-attached':
			'leaving | accepted | {"presences":["slot","other-slot"]} | [{"type":"mount-indicator","presence":"other-slot"}]',
		'presence-attached/known': 'leaving | ignored | {} | []',
		'presence-detached': 'leaving | accepted | {"presences":[]} | []',
		'presence-detached/unknown': 'leaving | ignored | {} | []',
		'wait-ended/frame': 'leaving | ignored | {} | []',
		'wait-ended/animations':
			'unchecked | accepted | {"kind":"unchecked"} | [{"type":"unmount-indicator","presence":"slot"}]',
		'wait-ended/stale': 'leaving | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	destroyed: {
		'checked-initialised': 'destroyed | ignored | {} | []',
		'checked-initialised/unchecked': 'destroyed | ignored | {} | []',
		'checked-input-changed': 'destroyed | ignored | {} | []',
		'checked-input-changed/unchecked': 'destroyed | ignored | {} | []',
		'disabled-input-changed': 'destroyed | ignored | {} | []',
		'indicator-attached': 'destroyed | ignored | {} | []',
		'indicator-attached/known': 'destroyed | ignored | {} | []',
		'indicator-detached': 'destroyed | ignored | {} | []',
		'indicator-detached/unknown': 'destroyed | ignored | {} | []',
		'presence-attached': 'destroyed | ignored | {} | []',
		'presence-attached/known': 'destroyed | ignored | {} | []',
		'presence-detached': 'destroyed | ignored | {} | []',
		'presence-detached/unknown': 'destroyed | ignored | {} | []',
		'wait-ended/frame': 'destroyed | ignored | {} | []',
		'wait-ended/animations': 'destroyed | ignored | {} | []',
		'wait-ended/stale': 'destroyed | ignored | {} | []',
		destroyed: 'destroyed | ignored | {} | []',
	},
};

function declared(source: string, union: string, discriminant: string): string[] {
	const start = source.indexOf(`export type ${union}`);
	if (start === -1) throw new Error(`${union} is not declared in brn-radio-model.ts`);
	const end = source.indexOf('\n\n', start);
	const block = source.slice(start, end === -1 ? undefined : end);
	const found = [...block.matchAll(new RegExp(`\\b${discriminant}: '([^']+)'`, 'g'))].map((match) => match[1] ?? '');
	return [...new Set(found)].sort();
}

function typeOf(column: string): string {
	return column.split('/')[0] ?? column;
}

describe('radio transition table', () => {
	for (const row of Object.keys(table) as RadioRow[]) {
		describe(row, () => {
			for (const column of Object.keys(table[row]) as RadioColumn[]) {
				test(column, () => {
					expect(radioOutcomeOf(row, column)).toBe(table[row][column]);
				});
			}
		});
	}

	describe('coverage', () => {
		let stateKinds: string[] = [];
		let eventTypes: string[] = [];

		it('reads the declared kinds and event types', async () => {
			const source = await commands.readFile('radio-group-next/src/lib/model/brn-radio-model.ts');
			stateKinds = declared(source, 'BrnRadioState', 'kind');
			eventTypes = declared(source, 'BrnRadioEvent', 'type');
			expect(eventTypes.length).toBeGreaterThan(0);
		});

		it('has a row for every state kind', () => {
			expect([...new Set(Object.keys(table).map(typeOf))].sort()).toEqual(stateKinds);
			expect(Object.entries(radioStarts).map(([row, state]) => [row, state.kind])).toEqual(
				Object.keys(radioStarts).map((row) => [row, typeOf(row)]),
			);
		});

		it('has a column for every event type, and every row has every column', () => {
			expect([...new Set(Object.keys(radioColumns).map(typeOf))].sort()).toEqual(eventTypes);
			expect(Object.entries(radioColumns).map(([column, event]) => [column, event.type])).toEqual(
				Object.keys(radioColumns).map((column) => [column, typeOf(column)]),
			);
			for (const row of Object.keys(table) as RadioRow[]) {
				expect(Object.keys(table[row])).toEqual(Object.keys(radioColumns));
			}
		});
	});
});
