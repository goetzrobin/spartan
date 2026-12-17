import { brnFocusStaysInside } from './focus-stays-inside';

describe(brnFocusStaysInside.name, () => {
	function host(): { readonly root: HTMLElement; readonly child: HTMLElement; readonly outside: HTMLElement } {
		const root = document.createElement('div');
		const child = document.createElement('button');
		const outside = document.createElement('button');
		root.append(child);
		document.body.append(root, outside);
		return { root, child, outside };
	}

	afterEach(() => document.body.replaceChildren());

	it('is true when focus moves to an element inside the host', () => {
		const { root, child } = host();
		expect(brnFocusStaysInside(root, new FocusEvent('focusout', { relatedTarget: child }))).toBe(true);
	});

	it('is true when focus moves to the host itself', () => {
		const { root } = host();
		expect(brnFocusStaysInside(root, new FocusEvent('focusout', { relatedTarget: root }))).toBe(true);
	});

	it('is false when focus moves to an element outside the host', () => {
		const { root, outside } = host();
		expect(brnFocusStaysInside(root, new FocusEvent('focusout', { relatedTarget: outside }))).toBe(false);
	});

	it('is false when focus leaves the document', () => {
		const { root } = host();
		expect(brnFocusStaysInside(root, new FocusEvent('focusout', { relatedTarget: null }))).toBe(false);
	});
});
