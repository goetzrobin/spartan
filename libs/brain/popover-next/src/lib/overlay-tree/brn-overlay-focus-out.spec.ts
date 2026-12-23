import { TestBed } from '@angular/core/testing';
import { brnDragPressPolicy } from '../model/brn-overlay-press-policy';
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
		takesEscape: () => true,
		pressPolicy: () => brnDragPressPolicy('none'),
		watchesCloseRequests: () => false,
		onOutsidePress: () => undefined,
		onEscape: () => ({ dismissed: false, propagation: 'allowed' }),
		onFocusOut: () => {
			log.push(`${name} focus-out`);
		},
	});
	return { popup, trigger };
}

describe('BrnOverlayTree focus leaving an overlay', () => {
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
		const child = open(tree, log, 'child', document.body);
		child.popup.focus();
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

	it('does not report focus moving between elements outside overlays that never held focus', () => {
		const log: string[] = [];
		const parent = open(tree, log, 'parent', document.body);
		open(tree, log, 'child', parent.popup);
		element('button', document.body).focus();
		element('button', document.body).focus();
		expect(log).toEqual([]);
	});

	it('does not report focus on an element inside the parent popup when it comes from nowhere', () => {
		const log: string[] = [];
		const parent = open(tree, log, 'parent', document.body);
		open(tree, log, 'child', parent.popup);
		element('button', parent.popup).focus();
		expect(log).toEqual([]);
	});

	it('reports focus that leaves a trigger inside a shadow root for the light DOM (own test, no upstream trace)', () => {
		const log: string[] = [];
		const host = element('div', document.body);
		const trigger = document.createElement('button');
		host.attachShadow({ mode: 'open' }).append(trigger);
		const popup = element('div', document.body);
		tree.register({
			elements: () => [popup, trigger],
			popup: () => popup,
			opener: () => trigger,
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
			onFocusOut: () => {
				log.push('shadow focus-out');
			},
		});
		trigger.focus();
		element('button', document.body).focus();
		expect(log).toEqual(['shadow focus-out']);
	});

	it('focus leaving the reference closes the floating element while it is open [ffm-1]', () => {
		const log: string[] = [];
		const { trigger } = open(tree, log, 'floating', document.body);
		const last = element('button', document.body);
		trigger.focus();
		last.focus();
		expect(document.activeElement).toBe(last);
		expect(log).toEqual(['floating focus-out']);
	});

	it('focus leaving the floating element to an unrelated element closes it (own test, no upstream trace)', () => {
		const log: string[] = [];
		const { popup } = open(tree, log, 'floating', document.body);
		element('button', popup).focus();
		element('button', document.body).focus();
		expect(log).toEqual(['floating focus-out']);
	});

	it('keeps an overlay that never held focus open when focus moves elsewhere (own test, no upstream trace)', () => {
		const log: string[] = [];
		const held = open(tree, log, 'held', document.body);
		open(tree, log, 'untouched', document.body);
		element('button', held.popup).focus();
		element('button', document.body).focus();
		element('button', document.body).focus();
		expect(log).toEqual(['held focus-out']);
	});
});
