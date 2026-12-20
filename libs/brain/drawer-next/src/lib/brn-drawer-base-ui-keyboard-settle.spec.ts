import {
	fakeRect,
	fakeRectFrom,
	fakeScrollSize,
	fillContent,
	flushAnimationFrames,
	inset,
	instantScroll,
	keyboardAt,
	keyboardRestores,
	renderKeyboard,
	restoreKeyboardMocks,
	tapTouches,
} from './brn-drawer-keyboard-testing.test';
import { need } from './brn-drawer-testing.test';
import { pointHitsAt } from './brn-drawer-viewport-testing.test';

afterEach(() => {
	vi.useRealTimers();
	restoreKeyboardMocks();
	vi.restoreAllMocks();
});

function hits(element: Element): void {
	keyboardRestores.push(pointHitsAt(() => element));
}

describe('BrnDrawerVirtualKeyboardProvider settling the alignment, from Base UI DrawerVirtualKeyboardProvider.test.tsx', () => {
	it('clears keyboard state when a tapped input redirects focus away [drw-226]', async () => {
		keyboardAt(500);
		await renderKeyboard((host) => host.scrollStyle.set(''));
		fillContent('<input data-testid="input" type="text" /><button data-testid="other" type="button"></button>');
		const input = need('input');
		const other = need('other');
		input.addEventListener('focusin', () => other.focus());
		hits(input);
		vi.useFakeTimers();

		tapTouches(input, { x: 12, y: 34 });
		await vi.runAllTimersAsync();

		expect(other).toHaveFocus();
		expect(inset()).toBe('0px');
	});

	it('clears keyboard state when a tapped input blurs itself [drw-227]', async () => {
		keyboardAt(500);
		await renderKeyboard((host) => {
			host.initialFocus.set(false);
			host.scrollStyle.set('overflow-y: auto; overflow-anchor: auto; padding-bottom: 20px');
		});
		const scroll = need('scroll');
		const input = need('input');
		fakeScrollSize(scroll, 420, 1200);
		fakeRect(scroll, 300, 420);
		fakeRect(input, 650, 40);
		input.addEventListener('focusin', () => input.blur());
		hits(input);

		tapTouches(input, { x: 12, y: 34 });
		await flushAnimationFrames(3);

		expect(input).not.toHaveFocus();
		expect(inset()).toBe('0px');
		expect(scroll.style.paddingBottom).toBe('20px');
		expect(scroll.style.scrollPaddingBottom).toBe('');
	});

	it('defers the alignment scroll until the destination stops moving [drw-228]', async () => {
		const visualViewport = keyboardAt(800);
		await renderKeyboard((host) => host.scrollStyle.set('height: 420px; overflow-y: auto'));
		const scroll = need('scroll');
		const input = need('input');
		fakeScrollSize(scroll, 420, 1200);
		const geometry = { bottom: 380 };
		fakeRectFrom(scroll, () => new DOMRect(0, 300, 320, geometry.bottom - 300));
		fakeRectFrom(input, () => new DOMRect(0, 650 - scroll.scrollTop, 320, 40));
		const scrollToSpy = instantScroll(scroll);
		vi.useFakeTimers();

		visualViewport.resize(500);
		input.focus();

		vi.advanceTimersToNextFrame();
		geometry.bottom = 480;
		await vi.runAllTimersAsync();

		expect(scroll.scrollTop).toBe(280);
		expect(scrollToSpy).toHaveBeenCalledTimes(1);
		expect(scrollToSpy).not.toHaveBeenCalledWith(expect.objectContaining({ top: 330 }));
	});

	it('eventually aligns when geometry never settles [drw-229]', async () => {
		keyboardAt(500);
		await renderKeyboard((host) => {
			host.initialFocus.set(false);
			host.scrollStyle.set('height: 420px; overflow-y: auto');
		});
		const scroll = fillContent('<input data-testid="input" type="text" />');
		const input = need('input');
		const ticks = { count: 0 };
		fakeScrollSize(scroll, 420, 1200);
		fakeRectFrom(scroll, () => {
			ticks.count += 1;
			const top = ticks.count % 2 === 0 ? 100 : 200;
			return new DOMRect(0, top, 320, 300);
		});
		fakeRect(input, 650, 40);
		const scrollToSpy = vi.fn();
		scroll.scrollTo = scrollToSpy;
		vi.useFakeTimers();

		input.focus();
		for (let index = 0; index < 65; index += 1) vi.advanceTimersToNextFrame();

		expect(scrollToSpy).toHaveBeenCalledTimes(1);
	});

	it('realigns a tapped field in the scrollable body when the keyboard is already open for a field outside it [drw-230]', async () => {
		const visualViewport = keyboardAt(800);
		await renderKeyboard((host) => host.scrollStyle.set('height: 420px; overflow-y: auto'));
		const scroll = fillContent('<div style="height: 900px"></div><textarea data-testid="textarea"></textarea>');
		const footer = document.createElement('div');
		footer.innerHTML = '<input data-testid="footer-input" type="text" />';
		need('popup').appendChild(footer);
		const textarea = need('textarea');
		const footerInput = need('footer-input');
		fakeScrollSize(scroll, 420, 1200);
		const geometry = { bottom: 380 };
		fakeRectFrom(scroll, () => new DOMRect(0, 100, 320, geometry.bottom - 100));
		fakeRectFrom(textarea, () => new DOMRect(0, 650 - scroll.scrollTop, 320, 40));
		instantScroll(scroll);

		const keyboardViewportHeight = 500;
		footerInput.focus();
		visualViewport.resize(keyboardViewportHeight);

		hits(textarea);
		tapTouches(textarea, { x: 24, y: 300 });

		expect(textarea).toHaveFocus();
		await vi.waitFor(() => expect(scroll.scrollTop).toBe(430));

		geometry.bottom = 480;

		await vi.waitFor(() => {
			const scrollRect = scroll.getBoundingClientRect();
			const textareaRect = textarea.getBoundingClientRect();
			const textareaCenter = (textareaRect.top + textareaRect.bottom) / 2;
			const visibleCenter = (scrollRect.top + Math.min(scrollRect.bottom, keyboardViewportHeight)) / 2;
			expect(textareaCenter).toBeCloseTo(visibleCenter, 0);
		});
	});

	it('does not blur and re-focus for focus changes while the keyboard is closed [drw-231]', async () => {
		keyboardAt(800);
		await renderKeyboard((host) => host.scrollStyle.set(''));
		fillContent('<input data-testid="first" type="text" /><input data-testid="second" type="text" />');
		const first = need('first');
		const second = need('second');
		first.focus();
		const blurSpy = vi.spyOn(second, 'blur');
		const focusSpy = vi.spyOn(second, 'focus');

		second.focus();

		expect(blurSpy).not.toHaveBeenCalled();
		expect(focusSpy).toHaveBeenCalledTimes(1);
		expect(second).toHaveFocus();
	});
});
