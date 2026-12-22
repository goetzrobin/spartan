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
	['none × element-registered', [], { type: 'element-registered', anchor: a }, [a]],
	['none × element-unregistered', [], { type: 'element-unregistered', anchor: a }, []],
	['one × element-registered', [a], { type: 'element-registered', anchor: b }, [a, b]],
	['one × element-registered in another role', [a], { type: 'element-registered', anchor: box }, [a, box]],
	['one × element-unregistered', [a], { type: 'element-unregistered', anchor: a }, []],
	['two × element-unregistered, the second', [a, b], { type: 'element-unregistered', anchor: b }, [a]],
	['two × element-unregistered, the first', [a, b], { type: 'element-unregistered', anchor: a }, [b]],
	['two roles × element-unregistered', [a, box], { type: 'element-unregistered', anchor: a }, [box]],
];

describe('combobox anchor elements', () => {
	for (const [name, elements, event, expected] of table) {
		it(name, () => {
			expect(nextBrnComboboxAnchorElements({ elements }, event).state).toEqual({ elements: expected });
		});
	}

	const outer: Anchor = { element: 'outer', role: 'anchor' };
	const inner: Anchor = { element: 'inner', role: 'anchor' };

	it('puts an anchor part before an input group, wherever the input is', () => {
		expect(brnComboboxAnchorOf({ elements: [outer, a] }, 'beside-trigger')).toBe('outer');
		expect(brnComboboxAnchorOf({ elements: [a, outer] }, 'in-popup')).toBe('outer');
	});

	it('takes the anchor part that registered last, so the inner one of two', () => {
		expect(brnComboboxAnchorOf({ elements: [outer, inner] }, 'beside-trigger')).toBe('inner');
	});

	it('takes the input group that registered last, and only when the input is beside the trigger', () => {
		expect(brnComboboxAnchorOf({ elements: [a, b] }, 'beside-trigger')).toBe('b');
		expect(brnComboboxAnchorOf({ elements: [a, b] }, 'in-popup')).toBeNull();
	});

	it('has no anchor without elements', () => {
		expect(brnComboboxAnchorOf({ elements: [] }, 'beside-trigger')).toBeNull();
	});
});
