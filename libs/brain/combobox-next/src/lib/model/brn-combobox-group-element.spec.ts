import { describe, expect, it } from 'vitest';
import {
	type BrnComboboxGroupElementEvent,
	type BrnComboboxGroupElementState,
	nextBrnComboboxGroupElement,
} from './brn-combobox-group-element';

const none: BrnComboboxGroupElementState<string> = { kind: 'none' };
const first: BrnComboboxGroupElementState<string> = { kind: 'registered', element: 'first' };
const second: BrnComboboxGroupElementState<string> = { kind: 'registered', element: 'second' };

const table: readonly (readonly [
	string,
	BrnComboboxGroupElementState<string>,
	BrnComboboxGroupElementEvent<string>,
	BrnComboboxGroupElementState<string>,
])[] = [
	['none × group-registered', none, { type: 'group-registered', element: 'first' }, first],
	['none × group-unregistered', none, { type: 'group-unregistered', element: 'first' }, none],
	['registered × group-registered', first, { type: 'group-registered', element: 'second' }, second],
	['registered × group-unregistered', first, { type: 'group-unregistered', element: 'first' }, none],
	[
		'registered × group-unregistered of another group',
		second,
		{ type: 'group-unregistered', element: 'first' },
		second,
	],
];

describe('combobox input group element', () => {
	for (const [name, state, event, expected] of table) {
		it(name, () => {
			expect(nextBrnComboboxGroupElement(state, event)).toEqual({ state: expected, commands: [], result: null });
		});
	}
});
