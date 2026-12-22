import { describe, expect, it } from 'vitest';
import {
	BRN_NO_MENU_INDICATORS,
	type BrnMenuIndicatorsEvent,
	type BrnMenuIndicatorsState,
	nextBrnMenuIndicatorsState,
} from './brn-menu-indicators-model';

const starts = {
	none: BRN_NO_MENU_INDICATORS,
	some: { kind: 'some', indicators: ['a'] },
	'some/two': { kind: 'some', indicators: ['a', 'b'] },
} as const satisfies Record<string, BrnMenuIndicatorsState<string>>;

const columns = {
	'indicator-added': { type: 'indicator-added', indicator: 'c' },
	'indicator-removed': { type: 'indicator-removed', indicator: 'a' },
	'indicator-removed/unknown': { type: 'indicator-removed', indicator: 'z' },
	'check-source-changed': { type: 'check-source-changed' },
} as const satisfies Record<string, BrnMenuIndicatorsEvent<string>>;

const table: Record<keyof typeof starts, Record<keyof typeof columns, string>> = {
	none: {
		'indicator-added': 'some(c) | ',
		'indicator-removed': 'none | ',
		'indicator-removed/unknown': 'none | ',
		'check-source-changed': 'none | ',
	},
	some: {
		'indicator-added': 'some(ac) | ',
		'indicator-removed': 'none | ',
		'indicator-removed/unknown': 'some(a) | ',
		'check-source-changed': 'some(a) | read-display(a)',
	},
	'some/two': {
		'indicator-added': 'some(abc) | ',
		'indicator-removed': 'some(b) | ',
		'indicator-removed/unknown': 'some(ab) | ',
		'check-source-changed': 'some(ab) | read-display(ab)',
	},
};

describe('menu indicators transition table', () => {
	for (const row of Object.keys(table) as (keyof typeof starts)[]) {
		for (const column of Object.keys(columns) as (keyof typeof columns)[]) {
			it(`${row} x ${column} gives ${table[row][column]}`, () => {
				const { state, commands } = nextBrnMenuIndicatorsState<string>(starts[row], columns[column]);
				const label = state.kind === 'none' ? state.kind : `${state.kind}(${state.indicators.join('')})`;
				const sent = commands.map((command) => `${command.type}(${command.indicators.join('')})`).join(', ');
				expect(`${label} | ${sent}`).toBe(table[row][column]);
			});
		}
	}
});
