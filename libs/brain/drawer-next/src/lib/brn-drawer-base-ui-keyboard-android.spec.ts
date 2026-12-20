import {
	fakeRectFrom,
	fakeScrollSize,
	flushAnimationFrames,
	keyboardAt,
	keyboardRestores,
	mockAndroid,
	mockResizableInnerHeight,
	mockVisualViewport,
	renderKeyboard,
	restoreKeyboardMocks,
} from './brn-drawer-keyboard-testing.test';
import { need } from './brn-drawer-testing.test';

afterEach(() => {
	vi.useRealTimers();
	restoreKeyboardMocks();
	vi.restoreAllMocks();
});

async function renderAlignmentDrawer(inputTop: number, textareaHeight?: number) {
	const inputHeight = textareaHeight ?? 40;
	await renderKeyboard((host) => host.scrollStyle.set('height: 420px; overflow-y: auto'));
	const scroll = need('scroll');
	if (textareaHeight !== undefined) {
		scroll.innerHTML = '<div style="height: 900px"></div><textarea data-testid="input"></textarea>';
	}
	const input = need('input');
	fakeScrollSize(scroll, 420, 1200);
	fakeRectFrom(scroll, () => new DOMRect(0, 300, 320, 420));
	fakeRectFrom(input, () => new DOMRect(0, inputTop - scroll.scrollTop, 320, inputHeight));
	return { scroll, input };
}

function onAndroid(android: boolean): void {
	if (android) keyboardRestores.push(mockAndroid());
}

function resizableViewports() {
	const innerHeight = mockResizableInnerHeight(800);
	keyboardRestores.push(() => innerHeight.restore());
	const visualViewport = mockVisualViewport(800);
	keyboardRestores.push(() => visualViewport.restore());
	return { innerHeight, visualViewport };
}

function instantScrollTops(scroll: HTMLElement) {
	const scrollToSpy = vi.fn((options?: ScrollToOptions | number) => {
		if (typeof options === 'object' && options.top !== undefined) scroll.scrollTop = options.top;
	});
	scroll.scrollTo = scrollToSpy as typeof scroll.scrollTo;
	return scrollToSpy;
}

function tops(scrollToSpy: ReturnType<typeof instantScrollTops>): (number | undefined)[] {
	return scrollToSpy.mock.calls.map(([options]) => (options as ScrollToOptions).top);
}

describe('BrnDrawerVirtualKeyboardProvider alignment on Android, from Base UI DrawerVirtualKeyboardProvider.test.tsx', () => {
	it.each([
		{ name: 'leaves a visible field in place on Android', android: true, expected: [] },
		{ name: 'centers a visible field elsewhere', android: false, expected: [50] },
		{
			name: 'reveals a covered field by the minimum distance on Android',
			android: true,
			inputTop: 650,
			expected: [206],
		},
		{ name: 'centers a covered field elsewhere', android: false, inputTop: 650, expected: [270] },
		{
			name: 'leaves a tall textarea that fits the visible band in place on Android',
			android: true,
			inputTop: 320,
			textareaHeight: 175,
			expected: [],
		},
		{
			name: 'reveals a covered tall textarea without hiding its bottom on Android',
			android: true,
			inputTop: 350,
			textareaHeight: 190,
			expected: [45],
		},
		{
			name: 'aligns the top of a textarea taller than the visible band on Android',
			android: true,
			inputTop: 350,
			textareaHeight: 300,
			expected: [50],
		},
	])('$name [drw-262]', async ({ android, inputTop = 430, textareaHeight, expected }) => {
		onAndroid(android);
		const visualViewport = keyboardAt(800);
		const { scroll, input } = await renderAlignmentDrawer(inputTop, textareaHeight);
		const scrollToSpy = instantScrollTops(scroll);
		expect(scroll.scrollTop).toBe(0);

		input.focus({ preventScroll: true });
		visualViewport.resize(500);
		await flushAnimationFrames(10);

		expect(tops(scrollToSpy)).toEqual(expected);
	});

	it('re-issues a canceled alignment scroll within a few frames [drw-263]', async () => {
		onAndroid(true);
		const visualViewport = keyboardAt(800);
		const { scroll, input } = await renderAlignmentDrawer(650);
		vi.useFakeTimers();
		const scrollToSpy = vi.fn();
		scroll.scrollTo = scrollToSpy;
		expect(scroll.scrollTop).toBe(0);

		input.focus({ preventScroll: true });
		visualViewport.resize(500);
		vi.advanceTimersToNextFrame();
		vi.advanceTimersToNextFrame();
		expect(scrollToSpy).toHaveBeenCalledTimes(1);

		for (let i = 0; i < 4; i += 1) vi.advanceTimersToNextFrame();
		expect(scrollToSpy).toHaveBeenCalledTimes(2);
		expect(scrollToSpy).toHaveBeenLastCalledWith(expect.objectContaining({ top: 206 }));
	});

	it.each([
		{
			name: 'reveals a covered field when the keyboard shrinks the layout viewport on Android',
			android: true,
			expected: [206],
		},
		{ name: 'does not treat a shrinking layout viewport as the keyboard elsewhere', android: false, expected: [] },
	])('$name [drw-264]', async ({ android, expected }) => {
		onAndroid(android);
		const { innerHeight, visualViewport } = resizableViewports();
		const { scroll, input } = await renderAlignmentDrawer(650);
		const scrollToSpy = instantScrollTops(scroll);
		expect(scroll.scrollTop).toBe(0);

		input.focus({ preventScroll: true });
		innerHeight.resize(500);
		visualViewport.resize(500);
		await flushAnimationFrames(10);

		expect(tops(scrollToSpy)).toEqual(expected);
	});

	it.each([
		{ name: 'adds no scroll slack for a sub-pixel overlap', bottom: 500.4, expected: '' },
		{ name: 'adds scroll slack for an overlap above a pixel', bottom: 502, expected: '18px' },
	])('$name [drw-265]', async ({ bottom, expected }) => {
		onAndroid(true);
		const { innerHeight, visualViewport } = resizableViewports();
		const { scroll, input } = await renderAlignmentDrawer(430);
		fakeRectFrom(scroll, () => new DOMRect(0, bottom - 420, 320, 420));
		expect(scroll.style.paddingBottom).toBe('');

		input.focus({ preventScroll: true });
		innerHeight.resize(500);
		visualViewport.resize(500);
		await flushAnimationFrames(10);

		expect(scroll.style.paddingBottom).toBe(expected);
	});

	it('does not treat a rotation as the keyboard on Android [drw-266]', async () => {
		onAndroid(true);
		const { innerHeight, visualViewport } = resizableViewports();
		const { scroll, input } = await renderAlignmentDrawer(650);
		const scrollToSpy = vi.fn();
		scroll.scrollTo = scrollToSpy;
		const innerWidth = Object.getOwnPropertyDescriptor(window, 'innerWidth');
		keyboardRestores.push(() => {
			if (innerWidth !== undefined) Object.defineProperty(window, 'innerWidth', innerWidth);
		});

		input.focus({ preventScroll: true });
		Object.defineProperty(window, 'innerWidth', { configurable: true, value: window.innerWidth + 400 });
		innerHeight.resize(500);
		visualViewport.resize(500);
		await flushAnimationFrames(10);

		expect(scrollToSpy).not.toHaveBeenCalled();
	});
});
