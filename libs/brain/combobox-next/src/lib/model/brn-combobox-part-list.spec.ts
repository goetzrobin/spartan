import { describe, expect, it } from 'vitest';
import { type BrnComboboxPartListEvent, nextBrnComboboxPartList } from './brn-combobox-part-list';

const table: readonly (readonly [string, readonly string[], BrnComboboxPartListEvent<string>, readonly string[]])[] = [
	['none × part-registered', [], { type: 'part-registered', part: 'a' }, ['a']],
	['none × part-unregistered', [], { type: 'part-unregistered', part: 'a' }, []],
	['some × part-registered', ['a'], { type: 'part-registered', part: 'b' }, ['a', 'b']],
	['some × part-registered again', ['a', 'b'], { type: 'part-registered', part: 'a' }, ['b', 'a']],
	['some × part-unregistered', ['a', 'b'], { type: 'part-unregistered', part: 'a' }, ['b']],
];

describe('combobox part list', () => {
	for (const [name, state, event, expected] of table) {
		it(name, () => {
			expect(nextBrnComboboxPartList(state, event)).toEqual({ state: expected, commands: [], result: null });
		});
	}
});
