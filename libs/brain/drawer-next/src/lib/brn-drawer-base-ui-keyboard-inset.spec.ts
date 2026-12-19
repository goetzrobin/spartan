import {
	fakeRect,
	fakeRectFrom,
	fakeScrollSize,
	fillContent,
	inset,
	instantScroll,
	keyboardAt,
	renderKeyboard,
	restoreKeyboardMocks,
} from './brn-drawer-keyboard-testing.test';
import { need } from './brn-drawer-testing.test';

afterEach(() => {
	restoreKeyboardMocks();
	vi.restoreAllMocks();
});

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
	it('adds scroll slack to a light-DOM scroller for an input inside a shadow root [drw-195]', async () => {
		const visualViewport = keyboardAt(800);
		await renderKeyboard();
		const scroll = fillContent('<div style="height: 900px"></div><div data-testid="host"></div>');
		const shadowRoot = need('host').attachShadow({ mode: 'open' });
		const input = document.createElement('input');
		input.type = 'text';
		shadowRoot.append(input);
		fakeScrollSize(scroll, 420, 1200);
		fakeRect(scroll, 300, 420);
		fakeRectFrom(input, () => new DOMRect(0, 650 - scroll.scrollTop, 320, 40));
		instantScroll(scroll);

		const keyboardViewportHeight = 500;
		input.focus();
		scroll.scrollTop = 0;
		visualViewport.resize(keyboardViewportHeight);

		await vi.waitFor(() => expect(Number.parseFloat(scroll.style.paddingBottom)).toBeGreaterThan(20));
		await vi.waitFor(() => expect(scroll.style.overflowAnchor).toBe('none'));
		await vi.waitFor(() => {
			const scrollRect = scroll.getBoundingClientRect();
			const inputRect = input.getBoundingClientRect();
			const inputCenter = (inputRect.top + inputRect.bottom) / 2;
			const visibleCenter = (scrollRect.top + keyboardViewportHeight) / 2;
			expect(inputCenter).toBeCloseTo(visibleCenter, 0);
		});
	});

	it('adds keyboard scroll slack to a potential scroll ancestor for textareas [drw-196]', async () => {
		const visualViewport = keyboardAt(800);
		await renderKeyboard((host) => host.scrollStyle.set('height: 420px; overflow-y: auto; padding-bottom: 20px'));
		const scroll = fillContent('<div style="height: 300px"></div><textarea data-testid="textarea"></textarea>');
		const textarea = need('textarea');
		fakeScrollSize(scroll, 420, 420);
		fakeScrollSize(textarea, 88, 88);
		fakeRect(scroll, 300, 420);
		fakeRect(textarea, 650, 40);

		textarea.focus();
		visualViewport.resize(500);

		await vi.waitFor(() => expect(Number.parseFloat(scroll.style.paddingBottom)).toBeGreaterThan(20));
		await vi.waitFor(() => expect(textarea.style.paddingBottom).toBe(''));
	});

	it('adds keyboard scroll slack to the scroll container, not an overflowing textarea [drw-197]', async () => {
		const visualViewport = keyboardAt(800);
		await renderKeyboard((host) => host.scrollStyle.set('height: 420px; overflow-y: auto; padding-bottom: 20px'));
		const scroll = fillContent('<div style="height: 300px"></div><textarea data-testid="textarea"></textarea>');
		const textarea = need('textarea') as HTMLTextAreaElement;
		textarea.value = 'line\n'.repeat(40);
		fakeScrollSize(scroll, 420, 800);
		fakeScrollSize(textarea, 88, 600);
		fakeRect(scroll, 300, 420);
		fakeRect(textarea, 650, 40);

		textarea.focus();
		visualViewport.resize(500);

		await vi.waitFor(() => expect(Number.parseFloat(scroll.style.paddingBottom)).toBeGreaterThan(20));
		expect(textarea.style.paddingBottom).toBe('');
	});

	it('sets the keyboard inset CSS variable for a focused input without a scroll target [drw-198]', async () => {
		const visualViewport = keyboardAt(800);
		await renderKeyboard((host) => host.scrollStyle.set(''));
		fillContent('<div><input data-testid="input" type="text" /></div>');
		const popup = need('popup');
		const input = need('input');

		input.focus();
		visualViewport.resize(500);

		await vi.waitFor(() => expect(inset()).toBe('300px'));
		await vi.waitFor(() => expect(getComputedStyle(popup).getPropertyValue('--drawer-keyboard-inset')).toBe('300px'));

		input.blur();

		await vi.waitFor(() => expect(inset()).toBe('0px'));
	});
});
