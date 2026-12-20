import { describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import {
	BRN_COMBOBOX_LIVE_REGION_QUIET,
	type BrnComboboxLiveRegionCommand,
	type BrnComboboxLiveRegionEvent,
	type BrnComboboxLiveRegionState,
	nextBrnComboboxLiveRegion,
} from './brn-combobox-live-region';

const rows: Record<BrnComboboxLiveRegionState['kind'], BrnComboboxLiveRegionState> = {
	quiet: BRN_COMBOBOX_LIVE_REGION_QUIET,
	marked: { kind: 'marked' },
	gone: { kind: 'gone' },
};

const columns = {
	'region-mounted': { type: 'region-mounted', hasText: true },
	'region-mounted/empty': { type: 'region-mounted', hasText: false },
	'marker-elapsed': { type: 'marker-elapsed' },
	'region-destroyed': { type: 'region-destroyed' },
} as const satisfies Record<string, BrnComboboxLiveRegionEvent>;

type Column = keyof typeof columns;

function described(command: BrnComboboxLiveRegionCommand): string {
	switch (command.type) {
		case 'mark-text':
		case 'unmark-text':
		case 'cancel-timer': {
			return command.type;
		}
		case 'start-timer': {
			return `start-timer ${command.duration}`;
		}
	}
}

const table: Record<BrnComboboxLiveRegionState['kind'], Record<Column, string>> = {
	quiet: {
		'region-mounted': 'marked | mark-text, start-timer 200',
		'region-mounted/empty': 'same | -',
		'marker-elapsed': 'same | -',
		'region-destroyed': 'gone | -',
	},
	marked: {
		'region-mounted': 'same | -',
		'region-mounted/empty': 'same | -',
		'marker-elapsed': 'quiet | unmark-text',
		'region-destroyed': 'gone | cancel-timer, unmark-text',
	},
	gone: {
		'region-mounted': 'same | -',
		'region-mounted/empty': 'same | -',
		'marker-elapsed': 'same | -',
		'region-destroyed': 'same | -',
	},
};

function outcome(row: BrnComboboxLiveRegionState['kind'], column: Column): string {
	const start = rows[row];
	const step = nextBrnComboboxLiveRegion(start, columns[column]);
	const state = step.state === start ? 'same' : step.state.kind;
	const said = step.commands.map(described);
	return `${state} | ${said.length === 0 ? '-' : said.join(', ')}`;
}

describe('combobox empty live region transition table', () => {
	for (const row of Object.keys(table) as BrnComboboxLiveRegionState['kind'][]) {
		describe(row, () => {
			for (const column of Object.keys(table[row]) as Column[]) {
				test(column, () => {
					expect(outcome(row, column)).toBe(table[row][column]);
				});
			}
		});
	}

	describe('coverage', () => {
		let source = '';

		it('reads the model source', async () => {
			source = await commands.readFile('combobox-next/src/lib/model/brn-combobox-live-region.ts');
			expect(source).toContain('export type BrnComboboxLiveRegionEvent');
		});

		it('has a row for every state kind and a column for every event type', () => {
			const kinds = [...source.matchAll(/kind: '([a-z-]+)' \}/g)].map((match) => match[1]);
			const types = [...source.matchAll(/type: '([a-z-]+)'(?:;| \})/g)].map((match) => match[1]);
			for (const kind of kinds) expect(Object.keys(table)).toContain(kind);
			for (const type of ['region-mounted', 'marker-elapsed', 'region-destroyed']) {
				expect(types).toContain(type);
				expect(Object.keys(columns).some((column) => column.split('/')[0] === type)).toBe(true);
			}
		});
	});
});
