import { describe, expect, test } from 'vitest';
import { type BrnRegionFocus, type BrnRegionFocusEvent, nextBrnRegionFocus } from './brn-form-control-region-focus';

const starts = {
	none: { kind: 'none' },
	held: { kind: 'held', region: 'a' },
} satisfies Record<BrnRegionFocus<string>['kind'], BrnRegionFocus<string>>;

const columns = {
	'region-entered': { type: 'region-entered', region: 'a' },
	'region-entered/other': { type: 'region-entered', region: 'b' },
	'region-left': { type: 'region-left', region: 'a' },
	'region-left/other': { type: 'region-left', region: 'b' },
	'region-removed': { type: 'region-removed', region: 'a' },
	'region-removed/other': { type: 'region-removed', region: 'b' },
} satisfies Record<`${BrnRegionFocusEvent<string>['type']}${'' | '/other'}`, BrnRegionFocusEvent<string>>;

const table: Record<keyof typeof starts, Record<keyof typeof columns, string>> = {
	none: {
		'region-entered': 'held a | -',
		'region-entered/other': 'held b | -',
		'region-left': 'none | -',
		'region-left/other': 'none | -',
		'region-removed': 'none | -',
		'region-removed/other': 'none | -',
	},
	held: {
		'region-entered': 'held a | -',
		'region-entered/other': 'held b | -',
		'region-left': 'none | -',
		'region-left/other': 'held a | -',
		'region-removed': 'none | lose-focus',
		'region-removed/other': 'held a | -',
	},
};

describe('region focus transition table', () => {
	for (const row of Object.keys(table) as (keyof typeof table)[]) {
		for (const column of Object.keys(columns) as (keyof typeof columns)[]) {
			test(`${row} > ${column}`, () => {
				const { state, commands } = nextBrnRegionFocus<string>(starts[row], columns[column]);
				const after = state.kind === 'held' ? `held ${state.region}` : state.kind;
				expect(`${after} | ${commands.map(({ type }) => type).join() || '-'}`).toBe(table[row][column]);
			});
		}
	}
});
