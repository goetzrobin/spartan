import { describe, expect, test } from 'vitest';
import {
	type BrnFormControlFocusScope,
	type BrnRegionFocus,
	type BrnRegionFocusEvent,
	nextBrnRegionFocus,
} from './brn-form-control-region-focus';

const starts = {
	none: { kind: 'none' },
	held: { kind: 'held', region: 'a' },
} satisfies Record<BrnRegionFocus<string>['kind'], BrnRegionFocus<string>>;

const lostInHostScope = 'none | -';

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
			for (const scope of ['registered', 'host'] satisfies BrnFormControlFocusScope[]) {
				test(`${scope} > ${row} > ${column}`, () => {
					const { state, commands } = nextBrnRegionFocus<string>(starts[row], columns[column], scope);
					const after = state.kind === 'held' ? `held ${state.region}` : state.kind;
					const outcome = scope === 'host' && column === 'region-removed' ? lostInHostScope : table[row][column];
					expect(`${after} | ${commands.map(({ type }) => type).join() || '-'}`).toBe(outcome);
				});
			}
		}
	}
});
