import { describe, expect, it } from 'vitest';
import {
	type BrnComboboxAnchorElement,
	type BrnComboboxAnchorElementsEvent,
	brnComboboxAnchorOf,
	nextBrnComboboxAnchorElements,
} from './brn-combobox-anchor-elements';

type Anchor = BrnComboboxAnchorElement<string>;

const a: Anchor = { element: 'a', role: 'input-group' };
const b: Anchor = { element: 'b', role: 'input-group' };
const box: Anchor = { element: 'a', role: 'anchor' };

const table: readonly (readonly [
	string,
	readonly Anchor[],
	BrnComboboxAnchorElementsEvent<string>,
	readonly Anchor[],
])[] = [
	['none × anchor-registered', [], { type: 'anchor-registered', anchor: a }, [a]],
	['none × anchor-unregistered', [], { type: 'anchor-unregistered', anchor: a }, []],
	['one × anchor-registered', [a], { type: 'anchor-registered', anchor: b }, [a, b]],
	['one × anchor-registered in another role', [a], { type: 'anchor-registered', anchor: box }, [a, box]],
	['one × anchor-unregistered', [a], { type: 'anchor-unregistered', anchor: a }, []],
	['two × anchor-unregistered, the second', [a, b], { type: 'anchor-unregistered', anchor: b }, [a]],
	['two × anchor-unregistered, the first', [a, b], { type: 'anchor-unregistered', anchor: a }, [b]],
	['two roles × anchor-unregistered', [a, box], { type: 'anchor-unregistered', anchor: a }, [box]],
];

describe('combobox anchor elements', () => {
	for (const [name, elements, event, expected] of table) {
		it(name, () => {
			expect(nextBrnComboboxAnchorElements({ elements }, event).state).toEqual({ elements: expected });
		});
	}

	it('finds the first element of a role', () => {
		expect(brnComboboxAnchorOf({ elements: [a, b, box] }, 'input-group')).toBe('a');
		expect(brnComboboxAnchorOf({ elements: [b, box] }, 'anchor')).toBe('a');
		expect(brnComboboxAnchorOf({ elements: [a, b] }, 'anchor')).toBeNull();
	});
});
