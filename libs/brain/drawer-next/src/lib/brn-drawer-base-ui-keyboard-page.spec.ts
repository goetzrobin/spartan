import {
	fakeScrollSize,
	fillContent,
	inset,
	keyboardAt,
	keyboardRestores,
	renderKeyboard,
	restoreKeyboardMocks,
} from './brn-drawer-keyboard-testing.test';
import { need } from './brn-drawer-testing.test';

afterEach(() => {
	restoreKeyboardMocks();
	vi.restoreAllMocks();
});

function pageScrolledTo(scrollY: number): void {
	const original = Object.getOwnPropertyDescriptor(window, 'scrollY');
	keyboardRestores.push(() => {
		if (original !== undefined) Object.defineProperty(window, 'scrollY', original);
	});
	Object.defineProperty(window, 'scrollY', { configurable: true, value: scrollY });
	window.dispatchEvent(new Event('scroll'));
}

describe('BrnDrawerVirtualKeyboardProvider page scroll and keyboard detection, from Base UI DrawerVirtualKeyboardProvider.test.tsx', () => {
	it('restores the page scroll position when a modal drawer page scrolls while the keyboard is open [drw-232]', async () => {
		const visualViewport = keyboardAt(800);
		await renderKeyboard((host) => {
			host.modal.set(true);
			host.scrollStyle.set('');
		});
		fillContent('<input data-testid="input" type="text" />');
		const input = need('input');

		input.focus();
		visualViewport.resize(500);

		const scrollToSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);

		pageScrolledTo(120);

		expect(scrollToSpy).toHaveBeenCalledWith({ left: 0, top: 0, behavior: 'instant' });
	});

	it('does not restore the page scroll position for a non-modal drawer [drw-233]', async () => {
		const visualViewport = keyboardAt(800);
		await renderKeyboard((host) => host.scrollStyle.set(''));
		fillContent('<input data-testid="input" type="text" />');
		const input = need('input');

		input.focus();
		visualViewport.resize(500);

		const scrollToSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);

		pageScrolledTo(120);

		expect(scrollToSpy).not.toHaveBeenCalled();
	});

	it('does not treat a small visual viewport reduction as the software keyboard [drw-234]', async () => {
		const visualViewport = keyboardAt(800);
		await renderKeyboard((host) => host.scrollStyle.set('height: 420px; overflow-y: auto; padding-bottom: 20px'));
		const scroll = need('scroll');
		const input = need('input');
		fakeScrollSize(scroll, 420, 1200);

		input.focus();
		visualViewport.resize(750);

		await vi.waitFor(() => expect(inset()).toBe('0px'));
		expect(scroll.style.paddingBottom).toBe('20px');
		expect(scroll.style.overflowAnchor).toBe('');
	});

	it('computes the keyboard inset from a non-zero visual viewport offset [drw-235]', async () => {
		const visualViewport = keyboardAt(800);
		await renderKeyboard((host) => host.scrollStyle.set(''));
		fillContent('<input data-testid="input" type="text" />');
		const input = need('input');

		input.focus();
		visualViewport.scroll(40, 500);

		await vi.waitFor(() => expect(inset()).toBe('260px'));
	});
});
