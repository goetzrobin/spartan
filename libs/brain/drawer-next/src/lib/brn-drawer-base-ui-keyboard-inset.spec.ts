import {
	fakeRect,
	fakeRectFrom,
	fakeScrollSize,
	instantScroll,
	keyboardRestores,
	mockVisualViewport,
	mockWindowInnerHeight,
	renderKeyboard,
	restoreKeyboardMocks,
} from './brn-drawer-keyboard-testing.test';
import { need } from './brn-drawer-testing.test';

afterEach(() => {
	restoreKeyboardMocks();
	vi.restoreAllMocks();
});

function keyboardAt(height: number) {
	keyboardRestores.push(mockWindowInnerHeight(800));
	const visualViewport = mockVisualViewport(height);
	keyboardRestores.push(() => visualViewport.restore());
	return visualViewport;
}

describe('BrnDrawerVirtualKeyboardProvider keyboard inset and scroll slack, from Base UI DrawerVirtualKeyboardProvider.test.tsx', () => {
	it('compensates for keyboard overlap without adding extra spacing and centers the focused input [drw-193]', async () => {
		const visualViewport = keyboardAt(800);
		await renderKeyboard();
		const scroll = need('scroll');
		const input = need('input');
		fakeScrollSize(scroll, 420, 1200);
		fakeRect(scroll, 300, 420);
		fakeRectFrom(input, () => new DOMRect(0, 650 - scroll.scrollTop, 320, 40));
		instantScroll(scroll);

		const keyboardViewportHeight = 500;
		input.focus();
		scroll.scrollTop = 0;
		visualViewport.resize(keyboardViewportHeight);

		await vi.waitFor(() => expect(scroll.style.paddingBottom).toBe('240px'));
		await vi.waitFor(() => expect(scroll.style.scrollPaddingBottom).not.toBe(''));
		await vi.waitFor(() => expect(scroll.style.overflowAnchor).toBe('none'));
		await vi.waitFor(() => {
			const scrollRect = scroll.getBoundingClientRect();
			const inputRect = input.getBoundingClientRect();
			const inputCenter = (inputRect.top + inputRect.bottom) / 2;
			const visibleCenter = (scrollRect.top + keyboardViewportHeight) / 2;
			expect(inputCenter).toBeCloseTo(visibleCenter, 0);
		});

		input.blur();

		await vi.waitFor(() => expect(scroll.style.paddingBottom).toBe('20px'));
		await vi.waitFor(() => expect(scroll.style.scrollPaddingBottom).toBe(''));
		await vi.waitFor(() => expect(scroll.style.overflowAnchor).toBe('auto'));
	});

	it('tops the scroll container padding up to the visibility margin below the overlap [drw-194]', async () => {
		const visualViewport = keyboardAt(800);
		await renderKeyboard((host) => host.scrollStyle.set('height: 420px; overflow-y: auto; padding-bottom: 0px'));
		const scroll = need('scroll');
		const input = need('input');
		fakeScrollSize(scroll, 420, 1200);
		fakeRect(scroll, 300, 420);

		input.focus();
		visualViewport.resize(500);

		await vi.waitFor(() => expect(scroll.style.paddingBottom).toBe('236px'));

		input.blur();

		await vi.waitFor(() => expect(scroll.style.paddingBottom).toBe('0px'));
	});
});
