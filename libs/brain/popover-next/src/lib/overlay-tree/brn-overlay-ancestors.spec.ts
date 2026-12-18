import { TestBed } from '@angular/core/testing';
import { BrnOverlayTree } from './brn-overlay-tree';

interface Nested {
	readonly popup: HTMLElement;
	readonly trigger: HTMLElement;
}

function element(tag: string, parent: Element): HTMLElement {
	const node = document.createElement(tag);
	if (tag === 'div') node.tabIndex = -1;
	parent.append(node);
	return node;
}

function open(tree: BrnOverlayTree, log: string[], name: string, openedIn: Element): Nested {
	const popup = element('div', document.body);
	const trigger = element('button', openedIn);
	tree.register({
		elements: () => [popup, trigger],
		popup: () => popup,
		opener: () => trigger,
		roots: () => [],
		origin: () => null,
		holdsFocus: () => false,
		kind: () => 'popup',
		takesOutsidePress: () => true,
		onOutsidePress: () => undefined,
		onEscape: () => ({ dismissed: false, propagation: 'allowed' }),
		onFocusOut: () => {
			log.push(`${name} focus-out`);
		},
	});
	return { popup, trigger };
}

describe('BrnOverlayTree focus on an ancestor', () => {
	let tree: BrnOverlayTree;

	beforeEach(() => {
		document.body.innerHTML = '';
		tree = TestBed.inject(BrnOverlayTree);
	});

	it('does not report focus that lands on the popup of any popover a nested one opens from', () => {
		const log: string[] = [];
		const root = open(tree, log, 'root', document.body);
		const parent = open(tree, log, 'parent', root.popup);
		open(tree, log, 'child', parent.popup);
		parent.popup.focus();
		root.popup.focus();
		expect(log).toEqual([]);
	});

	it('does not report focus that lands on the trigger of an ancestor', () => {
		const log: string[] = [];
		const parent = open(tree, log, 'parent', document.body);
		open(tree, log, 'child', parent.popup);
		parent.trigger.focus();
		expect(log).toEqual([]);
	});

	it('still reports focus on the popup of a popover it does not open from', () => {
		const log: string[] = [];
		const other = open(tree, log, 'other', document.body);
		open(tree, log, 'child', document.body);
		other.popup.focus();
		expect(log).toEqual(['child focus-out']);
	});

	it('does not report focus that moves into the parent popup from outside the nested popover', () => {
		const log: string[] = [];
		const parent = open(tree, log, 'parent', document.body);
		open(tree, log, 'child', parent.popup);
		parent.trigger.focus();
		element('button', parent.popup).focus();
		expect(log).toEqual([]);
	});

	it('reports focus that moves from the nested popup into the parent popup', () => {
		const log: string[] = [];
		const parent = open(tree, log, 'parent', document.body);
		const child = open(tree, log, 'child', parent.popup);
		element('button', child.popup).focus();
		element('button', parent.popup).focus();
		expect(log).toEqual(['child focus-out']);
	});

	it('reports focus that moves from outside to an element outside every popover', () => {
		const log: string[] = [];
		const parent = open(tree, log, 'parent', document.body);
		open(tree, log, 'child', parent.popup);
		element('button', document.body).focus();
		element('button', document.body).focus();
		expect(log).toEqual(['child focus-out', 'parent focus-out', 'child focus-out', 'parent focus-out']);
	});

	it('still reports focus on an element inside the parent popup when it comes from nowhere', () => {
		const log: string[] = [];
		const parent = open(tree, log, 'parent', document.body);
		open(tree, log, 'child', parent.popup);
		element('button', parent.popup).focus();
		expect(log).toEqual(['child focus-out']);
	});
});
