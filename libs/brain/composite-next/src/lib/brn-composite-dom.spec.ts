import {
	brnCompositeCaretOf,
	brnCompositeInDocumentOrder,
	brnCompositeItemAt,
	brnCompositeMeasureOf,
	brnCompositeVisible,
} from './brn-composite-dom';
import { brnScrollCompositeItemIntoView } from './brn-composite-runner';

function append<Tag extends keyof HTMLElementTagNameMap>(
	tag: Tag,
	style: Partial<CSSStyleDeclaration> = {},
	parent: HTMLElement = document.body,
): HTMLElementTagNameMap[Tag] {
	const element = document.createElement(tag);
	Object.assign(element.style, style);
	parent.appendChild(element);
	return element;
}

describe('reading the page for a composite', () => {
	const created: HTMLElement[] = [];

	function make<Tag extends keyof HTMLElementTagNameMap>(
		tag: Tag,
		style: Partial<CSSStyleDeclaration> = {},
		parent?: HTMLElement,
	): HTMLElementTagNameMap[Tag] {
		const element = append(tag, style, parent);
		created.push(element);
		return element;
	}

	afterEach(() => {
		for (const element of created.splice(0)) element.remove();
	});

	it('treats hidden visibility styles as hidden [cmp-2]', () => {
		expect(brnCompositeVisible(make('div', { visibility: 'hidden' }))).toBe(false);
		expect(brnCompositeVisible(make('div', { visibility: 'collapse' }))).toBe(false);
		expect(brnCompositeVisible(make('div'))).toBe(true);
	});

	it('uses CSS visibility fallbacks when checkVisibility is unavailable [cmp-3]', () => {
		const visible = make('button');
		const displayHidden = make('button', { display: 'none' });
		const displayContents = make('button', { display: 'contents' });
		const contentHidden = make('button', { contentVisibility: 'hidden' });
		for (const element of [displayContents, contentHidden]) {
			Object.defineProperty(element, 'checkVisibility', { configurable: true, value: undefined });
		}
		expect(brnCompositeVisible(visible)).toBe(true);
		expect(brnCompositeVisible(displayHidden)).toBe(false);
		expect(brnCompositeVisible(displayContents)).toBe(false);
		expect(brnCompositeVisible(contentHidden)).toBe(true);
	});

	it('always treats natively disabled elements as disabled, unlike aria-disabled ones, in the page [cmp-4]', () => {
		const native = make('button');
		native.disabled = true;
		const aria = make('button');
		aria.setAttribute('aria-disabled', 'true');
		expect(brnCompositeMeasureOf(native).nativeDisabled).toBe(true);
		expect(brnCompositeMeasureOf(aria).nativeDisabled).toBe(false);
	});

	it('scrolls a container to an item that overflows it [cmp-1]', () => {
		const container = make('div', { width: '100px', height: '100px', overflow: 'auto', position: 'relative' });
		make('div', { width: '300px', height: '300px' }, container);
		const item = make(
			'div',
			{ position: 'absolute', left: '190px', top: '190px', width: '20px', height: '20px', scrollMarginRight: '5px' },
			container,
		);
		container.style.scrollPaddingBottom = '10px';

		brnScrollCompositeItemIntoView(container, item, 'ltr', 'both');
		expect({ left: container.scrollLeft, top: container.scrollTop }).toEqual({ left: 115, top: 120 });

		brnScrollCompositeItemIntoView(container, item, 'ltr', 'both');
		expect({ left: container.scrollLeft, top: container.scrollTop }).toEqual({ left: 115, top: 120 });
	});

	it('orders items by where they are in the document, detached ones last [ng-cmp-23]', () => {
		const list = make('div');
		const a = { element: make('span', {}, list) };
		const b = { element: make('span', {}, list) };
		const c = { element: make('span', {}, list) };
		const detached = { element: document.createElement('span') };
		expect(brnCompositeInDocumentOrder([c, detached, a, b])).toEqual([a, b, c, detached]);
	});

	it('finds the innermost item that holds an event target [ng-cmp-24]', () => {
		const outer = { element: make('div') };
		const inner = { element: make('div', {}, outer.element) };
		const leaf = make('span', {}, inner.element);
		expect(brnCompositeItemAt([outer, inner], leaf)).toBe(inner);
		expect(brnCompositeItemAt([outer, inner], outer.element)).toBe(outer);
		expect(brnCompositeItemAt([outer, inner], document.body)).toBeNull();
	});

	it('reads the caret of a text field, and none from a disabled one [ng-cmp-25]', () => {
		const input = make('input');
		input.value = 'abcd';
		input.setSelectionRange(1, 3);
		const pressed = (target: HTMLElement): KeyboardEvent => {
			const event = new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true });
			target.dispatchEvent(event);
			return event;
		};
		expect(brnCompositeCaretOf(pressed(input))).toEqual({ kind: 'field', start: 1, end: 3, length: 4 });
		input.setAttribute('aria-disabled', 'true');
		expect(brnCompositeCaretOf(pressed(input))).toEqual({ kind: 'none' });
		expect(brnCompositeCaretOf(pressed(make('button')))).toEqual({ kind: 'none' });
	});
});
