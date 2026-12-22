import { describe, expect, it } from 'vitest';
import {
	type BrnComboboxGroupElementsEvent,
	brnComboboxFirstGroup,
	nextBrnComboboxGroupElements,
} from './brn-combobox-group-elements';

const table: readonly (readonly [
	string,
	readonly string[],
	BrnComboboxGroupElementsEvent<string>,
	readonly string[],
])[] = [
	['none × group-registered', [], { type: 'group-registered', element: 'a' }, ['a']],
	['none × group-unregistered', [], { type: 'group-unregistered', element: 'a' }, []],
	['one × group-registered', ['a'], { type: 'group-registered', element: 'b' }, ['a', 'b']],
	['one × group-unregistered', ['a'], { type: 'group-unregistered', element: 'a' }, []],
	['two × group-unregistered, the second', ['a', 'b'], { type: 'group-unregistered', element: 'b' }, ['a']],
	['two × group-unregistered, the first', ['a', 'b'], { type: 'group-unregistered', element: 'a' }, ['b']],
];

describe('combobox input group elements', () => {
	for (const [name, elements, event, expected] of table) {
		it(name, () => {
			const { state } = nextBrnComboboxGroupElements({ elements }, event);
			expect(state).toEqual({ elements: expected });
			expect(brnComboboxFirstGroup(state)).toBe(expected[0] ?? null);
		});
	}
});
