import {
	fillContent,
	inset,
	instantScroll,
	keyboardAt,
	renderKeyboard,
	restoreKeyboardMocks,
} from './brn-drawer-keyboard-testing.test';
import { need } from './brn-drawer-testing.test';

const KEYBOARD = 300;
const POPUP = 500;
const LIST = 200;

const popup =
	'position: fixed; left: 0; right: 0; bottom: 0; box-sizing: border-box; display: flex; flex-direction: column; ' +
	'padding-bottom: var(--drawer-keyboard-inset, 0px);';
const scroller = 'min-height: 0; box-sizing: border-box; overflow-y: auto; padding-bottom: 20px;';

const shrinking = { popup: `${popup} height: ${POPUP}px`, scroller: `${scroller} flex: 1 1 0` };
const rising = { popup, scroller: `${scroller} height: ${LIST}px` };

afterEach(() => {
	vi.useRealTimers();
	restoreKeyboardMocks();
	vi.restoreAllMocks();
});

async function openKeyboard(layout: { readonly popup: string; readonly scroller: string }) {
	const height = window.innerHeight;
	const visualViewport = keyboardAt(height, height);
	await renderKeyboard((host) => {
		host.popupStyle.set(layout.popup);
		host.scrollStyle.set(layout.scroller);
	});
	const scroll = fillContent(
		'<div style="height: 450px"></div>' +
			'<input data-testid="field" type="text" style="display: block; box-sizing: border-box; height: 40px" />' +
			'<div style="height: 400px"></div>',
	);
	const scrollTo = instantScroll(scroll);
	need('field').focus({ preventScroll: true });
	vi.useFakeTimers();
	visualViewport.resize(height - KEYBOARD);
	return { scroll, scrollTo };
}

describe('BrnDrawerVirtualKeyboardProvider in a popup that makes room for the keyboard', () => {
	it('lays the scroller out once, without extra padding for a part that the keyboard no longer covers', async () => {
		const { scroll } = await openKeyboard(shrinking);
		expect(scroll.clientHeight).toBe(POPUP);

		vi.advanceTimersToNextFrame();
		expect(inset()).toBe(`${KEYBOARD}px`);
		expect(scroll.clientHeight).toBe(POPUP - KEYBOARD);
		expect(scroll.style.paddingBottom).toBe('20px');
		const height = scroll.scrollHeight;

		vi.advanceTimersToNextFrame();
		expect(scroll.style.paddingBottom).toBe('20px');
		expect(scroll.scrollHeight).toBe(height);
	});

	it.each([
		['shrinks the scroller', shrinking],
		['lifts the scroller', rising],
	])('scrolls to the field in the frame after the inset, when the inset %s', async (_name, layout) => {
		const { scroll, scrollTo } = await openKeyboard(layout);

		vi.advanceTimersToNextFrame();
		expect(inset()).toBe(`${KEYBOARD}px`);
		expect(scrollTo).not.toHaveBeenCalled();

		vi.advanceTimersToNextFrame();
		expect(scrollTo).toHaveBeenCalledTimes(1);
		const field = need('field').getBoundingClientRect();
		const band = scroll.getBoundingClientRect();
		expect(Math.abs(field.top + field.bottom - band.top - band.bottom)).toBeLessThanOrEqual(2);
	});

	it('scrolls to the field at all after a single resize that lifts the scroller', async () => {
		const { scrollTo } = await openKeyboard(rising);

		await vi.runAllTimersAsync();
		expect(scrollTo).toHaveBeenCalledTimes(1);
	});
});
