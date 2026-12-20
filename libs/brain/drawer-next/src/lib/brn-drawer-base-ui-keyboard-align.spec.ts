import {
	fakeRect,
	fakeRectFrom,
	fakeScrollSize,
	fillContent,
	instantScroll,
	keyboardAt,
	renderKeyboard,
	restoreKeyboardMocks,
} from './brn-drawer-keyboard-testing.test';
import { need } from './brn-drawer-testing.test';

afterEach(() => {
	vi.useRealTimers();
	restoreKeyboardMocks();
	vi.restoreAllMocks();
});

async function renderTwoFields() {
	await renderKeyboard((host) => host.scrollStyle.set('height: 420px; overflow-y: auto; padding-bottom: 20px'));
	const scroll = fillContent(
		'<input data-testid="first" type="text" /><div style="height: 900px"></div>' +
			'<input data-testid="second" type="text" />',
	);
	const first = need('first');
	const second = need('second');
	fakeScrollSize(scroll, 420, 1200);
	fakeRect(scroll, 300, 420);
	fakeRectFrom(first, () => new DOMRect(0, 380 - scroll.scrollTop, 320, 40));
	fakeRectFrom(second, () => new DOMRect(0, 650 - scroll.scrollTop, 320, 40));
	return { scroll, first, second };
}

describe('BrnDrawerVirtualKeyboardProvider aligning the focused field, from Base UI DrawerVirtualKeyboardProvider.test.tsx', () => {
	it('overrides the incoming field geometry when focus moves without a tap while the keyboard is open [drw-221]', async () => {
		const visualViewport = keyboardAt(800);
		await renderKeyboard((host) => host.scrollStyle.set(''));
		fillContent('<input data-testid="first" type="text" /><input data-testid="second" type="text" />');
		const first = need('first');
		const second = need('second');

		first.focus();
		visualViewport.resize(500);

		const transforms: string[] = [];
		const onFocusOut = () => transforms.push(second.style.transform);
		document.addEventListener('focusout', onFocusOut);
		const blurSpy = vi.spyOn(second, 'blur');
		const focusSpy = vi.spyOn(second, 'focus');
		const onFocus = vi.fn();
		second.addEventListener('focus', onFocus);
		const optionsDuringFocusIn: (FocusOptions | undefined)[] = [];
		second.addEventListener('focusin', () => optionsDuringFocusIn.push(focusSpy.mock.lastCall?.[0]));

		try {
			second.focus();

			expect(transforms[0]).toContain('translateY');
			expect(second.style.transform).toBe('');
			expect(second.style.opacity).toBe('');
			expect(blurSpy).not.toHaveBeenCalled();
			expect(optionsDuringFocusIn[0]).toEqual({ preventScroll: true });
			expect(focusSpy).toHaveBeenCalledTimes(2);
			expect(onFocus).toHaveBeenCalledTimes(1);
			expect(second).toHaveFocus();
		} finally {
			document.removeEventListener('focusout', onFocusOut);
		}
	});

	it('centers a field focused without a tap inside the scrollable body [drw-222]', async () => {
		const visualViewport = keyboardAt(800);
		const { scroll, first, second } = await renderTwoFields();
		instantScroll(scroll);

		const keyboardViewportHeight = 500;
		first.focus();
		scroll.scrollTop = 0;
		visualViewport.resize(keyboardViewportHeight);

		second.focus();

		await vi.waitFor(() => {
			const scrollRect = scroll.getBoundingClientRect();
			const secondRect = second.getBoundingClientRect();
			const secondCenter = (secondRect.top + secondRect.bottom) / 2;
			const visibleCenter = (scrollRect.top + keyboardViewportHeight) / 2;
			expect(secondCenter).toBeCloseTo(visibleCenter, 0);
		});
	});

	it('does not restart a progressing or settled reduced-motion alignment scroll [drw-223]', async () => {
		const visualViewport = keyboardAt(800);
		vi.spyOn(window, 'matchMedia').mockImplementation(
			(query) => ({ matches: query === '(prefers-reduced-motion: reduce)' }) as MediaQueryList,
		);
		const { scroll, first, second } = await renderTwoFields();
		vi.useFakeTimers();
		const scrollToSpy = vi.fn();
		scroll.scrollTo = scrollToSpy;

		first.focus();
		visualViewport.resize(500);

		scrollToSpy.mockClear();

		second.focus();
		vi.advanceTimersToNextFrame();
		vi.advanceTimersToNextFrame();

		expect(scrollToSpy).toHaveBeenCalledWith({ top: 270, behavior: 'auto' });

		scroll.scrollTop = 100;
		await vi.advanceTimersByTimeAsync(150);
		expect(scrollToSpy).toHaveBeenCalledTimes(1);

		scroll.scrollTop = 270;
		await vi.runAllTimersAsync();

		expect(scroll.scrollTop).toBe(270);
		expect(scrollToSpy).toHaveBeenCalledTimes(1);
	});

	it('re-issues the alignment scroll when a delayed realign pass finds it stalled [drw-224]', async () => {
		const visualViewport = keyboardAt(800);
		const { scroll, first, second } = await renderTwoFields();
		const scrollToSpy = vi.fn();
		scroll.scrollTo = scrollToSpy;

		first.focus();
		visualViewport.resize(500);

		scrollToSpy.mockClear();

		second.focus();

		await vi.waitFor(() => expect(scrollToSpy.mock.calls.length).toBeGreaterThanOrEqual(2));
		expect(scrollToSpy).toHaveBeenLastCalledWith(expect.objectContaining({ top: 270 }));
	});

	it('stops pending realignment once the user starts scrolling while geometry is changing [drw-225]', async () => {
		const visualViewport = keyboardAt(800);
		const { scroll, first, second } = await renderTwoFields();
		vi.useFakeTimers();
		const geometry = { bottom: 380 };
		fakeRectFrom(scroll, () => new DOMRect(0, 300, 320, geometry.bottom - 300));
		const scrollToSpy = vi.fn();
		scroll.scrollTo = scrollToSpy;

		first.focus();
		visualViewport.resize(500);

		scrollToSpy.mockClear();

		second.focus();
		vi.advanceTimersToNextFrame();
		scroll.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));

		for (const bottom of [400, 440, 480, 480]) {
			geometry.bottom = bottom;
			vi.advanceTimersToNextFrame();
		}

		await vi.runAllTimersAsync();

		expect(scrollToSpy).not.toHaveBeenCalled();
	});
});
