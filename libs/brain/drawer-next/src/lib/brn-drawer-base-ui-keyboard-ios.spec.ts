import {
	fakeRectFrom,
	fakeScrollSize,
	inset,
	keyboardRestores,
	mockResizableInnerHeight,
	mockSmallViewportHeight,
	mockVisualViewport,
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

function viewports() {
	const innerHeight = mockResizableInnerHeight(800);
	keyboardRestores.push(() => innerHeight.restore());
	const visualViewport = mockVisualViewport(800);
	keyboardRestores.push(() => visualViewport.restore());
	return { innerHeight, visualViewport };
}

function smallViewport() {
	const small = mockSmallViewportHeight(800);
	keyboardRestores.push(() => small.restore());
	return small;
}

async function renderKeyboardDrawer() {
	await renderKeyboard((host) => host.scrollStyle.set('height: 420px; overflow-y: auto; padding-bottom: 20px'));
	return { scroll: need('scroll'), input: need('input') };
}

function mockScrollGeometry(scroll: HTMLElement, input: HTMLElement): void {
	fakeScrollSize(scroll, 380, 1200);
	fakeRectFrom(scroll, () => new DOMRect(0, 100, 320, 380));
	fakeRectFrom(input, () => new DOMRect(0, 650 - scroll.scrollTop, 320, 40));
}

describe('BrnDrawerVirtualKeyboardProvider layout viewport resized for the keyboard (Chrome on iOS), from Base UI DrawerVirtualKeyboardProvider.test.tsx', () => {
	it('applies no keyboard inset or slack when the small viewport follows the keyboard [drw-255]', async () => {
		const { innerHeight, visualViewport } = viewports();
		const small = smallViewport();
		const { scroll, input } = await renderKeyboardDrawer();
		vi.useFakeTimers();
		fakeRectFrom(scroll, () => new DOMRect(0, window.innerHeight - 500, 320, 420));

		input.focus();
		small.set(500);
		visualViewport.resize(500);
		vi.advanceTimersToNextFrame();
		expect(inset()).toBe('0px');
		expect(scroll.style.paddingBottom).toBe('20px');

		innerHeight.resize(650);
		vi.advanceTimersToNextFrame();
		expect(inset()).toBe('0px');
		expect(scroll.style.paddingBottom).toBe('20px');
	});

	it('aligns the focused field once the layout viewport has shrunk to the visual viewport [drw-256]', async () => {
		const { innerHeight, visualViewport } = viewports();
		const { scroll, input } = await renderKeyboardDrawer();
		vi.useFakeTimers();
		mockScrollGeometry(scroll, input);
		scroll.scrollTo = ((options?: ScrollToOptions | number) => {
			if (typeof options === 'object' && options.top !== undefined) scroll.scrollTop = options.top;
		}) as typeof scroll.scrollTo;

		input.focus();
		scroll.scrollTop = 0;
		visualViewport.resize(500);
		vi.advanceTimersToNextFrame();
		innerHeight.resize(500);
		await vi.advanceTimersByTimeAsync(200);

		const inputRect = input.getBoundingClientRect();
		expect((inputRect.top + inputRect.bottom) / 2).toBeCloseTo((100 + 480) / 2, 0);
		expect(inset()).toBe('0px');
		expect(scroll.style.paddingBottom).toBe('20px');
	});

	it('scrolls the focused field once the layout viewport reaches the visual viewport [drw-257]', async () => {
		const { innerHeight, visualViewport } = viewports();
		const small = smallViewport();
		const { scroll, input } = await renderKeyboardDrawer();
		vi.useFakeTimers();
		mockScrollGeometry(scroll, input);
		const scrollToSpy = vi.spyOn(scroll, 'scrollTo').mockImplementation(() => undefined);

		input.focus();
		small.set(500);
		visualViewport.resize(500);
		vi.advanceTimersToNextFrame();
		innerHeight.resize(700);
		vi.advanceTimersToNextFrame();
		innerHeight.resize(600);
		vi.advanceTimersToNextFrame();
		vi.advanceTimersToNextFrame();
		vi.advanceTimersToNextFrame();
		expect(scrollToSpy).not.toHaveBeenCalled();

		innerHeight.resize(500);
		vi.advanceTimersToNextFrame();
		vi.advanceTimersToNextFrame();
		expect(scrollToSpy).toHaveBeenCalledTimes(1);
	});

	it('waits for the layout viewport to grow to a shorter keyboard before scrolling [drw-258]', async () => {
		const { innerHeight, visualViewport } = viewports();
		const small = smallViewport();
		const { scroll, input } = await renderKeyboardDrawer();
		vi.useFakeTimers();
		mockScrollGeometry(scroll, input);
		const scrollToSpy = vi.spyOn(scroll, 'scrollTo').mockImplementation(() => undefined);

		input.focus();
		small.set(500);
		visualViewport.resize(500);
		vi.advanceTimersToNextFrame();
		innerHeight.resize(500);
		await vi.advanceTimersByTimeAsync(2000);
		expect(scrollToSpy).toHaveBeenCalledTimes(1);
		scrollToSpy.mockClear();

		small.set(540);
		visualViewport.resize(540);
		vi.advanceTimersToNextFrame();
		vi.advanceTimersToNextFrame();
		vi.advanceTimersToNextFrame();
		expect(scrollToSpy).not.toHaveBeenCalled();

		innerHeight.resize(540);
		vi.advanceTimersToNextFrame();
		vi.advanceTimersToNextFrame();
		expect(scrollToSpy).toHaveBeenCalledTimes(1);
	});

	it('does not treat a plain resize of both viewports as the software keyboard [drw-259]', async () => {
		const { innerHeight, visualViewport } = viewports();
		const { scroll, input } = await renderKeyboardDrawer();
		vi.useFakeTimers();
		mockScrollGeometry(scroll, input);
		const scrollToSpy = vi.spyOn(scroll, 'scrollTo').mockImplementation(() => undefined);

		input.focus();
		await vi.advanceTimersByTimeAsync(100);

		visualViewport.resize(500);
		innerHeight.resize(500);
		await vi.advanceTimersByTimeAsync(200);

		expect(scrollToSpy).not.toHaveBeenCalled();
		expect(['', '0px']).toContain(inset());
		expect(scroll.style.paddingBottom).toBe('20px');
	});

	it('clears the keyboard inset and slack once the layout viewport catches up with the visual viewport [drw-260]', async () => {
		const { innerHeight, visualViewport } = viewports();
		const { scroll, input } = await renderKeyboardDrawer();
		vi.useFakeTimers();
		const geometry = { bottom: 720 };
		fakeRectFrom(scroll, () => new DOMRect(0, geometry.bottom - 420, 320, 420));

		input.focus();
		visualViewport.resize(500);
		await vi.advanceTimersByTimeAsync(2000);
		expect(inset()).toBe('300px');
		expect(scroll.style.paddingBottom).toBe('240px');

		geometry.bottom = 480;
		innerHeight.resize(500);
		vi.advanceTimersToNextFrame();
		expect(inset()).toBe('0px');
		expect(scroll.style.paddingBottom).toBe('20px');
	});

	it('preserves native taps while the keyboard is open and refocuses once it closes [drw-261]', async () => {
		const { innerHeight, visualViewport } = viewports();
		const { input } = await renderKeyboardDrawer();
		vi.useFakeTimers();

		input.focus();
		visualViewport.resize(500);
		vi.advanceTimersToNextFrame();
		innerHeight.resize(500);
		await vi.advanceTimersByTimeAsync(200);

		const focusSpy = vi.spyOn(input, 'focus');
		keyboardRestores.push(pointHitsAt(() => input));

		expect(tapTouches(input, { x: 0, y: 0 }).defaultPrevented).toBe(false);
		expect(focusSpy).not.toHaveBeenCalled();

		visualViewport.resize(800);
		innerHeight.resize(800);
		await vi.advanceTimersByTimeAsync(200);

		expect(tapTouches(input, { x: 0, y: 0 }).defaultPrevented).toBe(true);
		expect(focusSpy).toHaveBeenCalledWith({ preventScroll: true });
	});
});
