import { TestBed } from '@angular/core/testing';
import { brnDragPressPolicy } from '../model/brn-overlay-press-policy';
import { BrnOverlayTree } from './brn-overlay-tree';

interface Nested {
	readonly popup: HTMLElement;
	readonly trigger: HTMLElement;
	readonly leave: () => void;
	readonly heldWithin: () => readonly string[];
}

interface Role {
	readonly holds?: boolean;
	readonly waitsFor?: readonly string[];
	readonly opener?: HTMLElement | null;
	readonly inline?: boolean;
}

function element(tag: string, parent: Element): HTMLElement {
	const node = document.createElement(tag);
	parent.append(node);
	return node;
}

describe('BrnOverlayTree, overlays opened inside another one', () => {
	const told: string[] = [];

	beforeEach(() => {
		told.length = 0;
	});

	afterEach(() => {
		document.body.replaceChildren();
	});

	function open(
		tree: BrnOverlayTree,
		name: string,
		within: Element,
		{ holds = true, waitsFor = [], opener = null, inline = false }: Role = {},
	): Nested {
		const popup = element('div', document.body);
		const trigger = element('button', within);
		const membership = tree.register({
			elements: () => (trigger.isConnected ? [popup, trigger] : [popup]),
			popup: () => (inline ? null : popup),
			nesting: () => ({
				id: name,
				area: () => popup,
				outerWaits: () => holds,
				waitsFor: (nested) => waitsFor.includes(nested),
				closedBy: () => 'pointer',
				onNestedClosed: (nested, by) => told.push(`${name}: ${nested} by ${by}`),
			}),
			opener: () => opener ?? trigger,
			roots: () => [],
			origin: () => null,
			holdsFocus: () => false,
			kind: () => 'popup',
			takesOutsidePress: () => true,
			takesEscape: () => true,
			pressPolicy: () => brnDragPressPolicy('none'),
			watchesCloseRequests: () => false,
			onOutsidePress: () => undefined,
			onEscape: () => ({ dismissed: false, propagation: 'allowed' }),
			onFocusOut: () => undefined,
		});
		return { popup, trigger, leave: membership.leave, heldWithin: () => tree.heldWithin(popup) };
	}

	it('tells the ones that wait for an overlay that it has closed, the innermost first', () => {
		const tree = TestBed.inject(BrnOverlayTree);
		const outer = open(tree, 'outer', document.body, { waitsFor: ['middle', 'inner'] });
		const middle = open(tree, 'middle', outer.popup, { waitsFor: ['inner'] });
		const inner = open(tree, 'inner', middle.popup);
		inner.leave();
		expect(told).toEqual(['middle: inner by pointer', 'outer: inner by pointer']);
		middle.leave();
		expect(told.at(-1)).toBe('outer: middle by pointer');
		outer.leave();
	});

	it('tells nobody about an overlay that nobody waits for', () => {
		const tree = TestBed.inject(BrnOverlayTree);
		const outer = open(tree, 'outer', document.body, { waitsFor: ['inner'] });
		open(tree, 'inner', outer.popup);
		open(tree, 'beside', outer.popup).leave();
		open(tree, 'elsewhere', document.body).leave();
		expect(told).toEqual([]);
	});

	it('tells the one that waits also when the trigger inside it is gone', () => {
		const tree = TestBed.inject(BrnOverlayTree);
		const outer = open(tree, 'outer', document.body, { waitsFor: ['inner'] });
		const inner = open(tree, 'inner', outer.popup);
		inner.trigger.remove();
		inner.leave();
		expect(told).toEqual(['outer: inner by pointer']);
		outer.leave();
	});

	it('holds an overlay through every level, but not for one that hover does not hold', () => {
		const tree = TestBed.inject(BrnOverlayTree);
		const outer = open(tree, 'outer', document.body);
		const pinned = open(tree, 'pinned', outer.popup, { holds: false });
		const inner = open(tree, 'inner', pinned.popup);
		expect(outer.heldWithin()).toEqual(['inner']);
		expect(pinned.heldWithin()).toEqual(['inner']);
		expect(inner.heldWithin()).toEqual([]);
	});

	it('does not hold an overlay for an inline one, which has no popup of its own, but holds an inline one for others', () => {
		const tree = TestBed.inject(BrnOverlayTree);
		const outer = open(tree, 'outer', document.body);
		const inline = open(tree, 'inline', outer.popup, { inline: true });
		expect(outer.heldWithin()).toEqual([]);
		open(tree, 'inner', inline.popup);
		expect(inline.heldWithin()).toEqual(['inner']);
		expect(outer.heldWithin()).toEqual(['inner']);
	});

	it('does not hold an overlay for one that was opened from elsewhere, though it has a trigger inside', () => {
		const tree = TestBed.inject(BrnOverlayTree);
		const outer = open(tree, 'outer', document.body);
		const opener = element('button', document.body);
		open(tree, 'shared', outer.popup, { opener });
		expect(outer.heldWithin()).toEqual([]);
	});
});
