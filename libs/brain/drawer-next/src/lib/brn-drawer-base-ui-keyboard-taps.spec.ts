import {
	fillContent,
	flushAnimationFrames,
	keyboardAt,
	keyboardRestores,
	mockAndroid,
	renderKeyboard,
	renderNestedKeyboard,
	renderShadowKeyboard,
	restoreKeyboardMocks,
	tapTouches,
	touchAt,
} from './brn-drawer-keyboard-testing.test';
import { need } from './brn-drawer-testing.test';
import { pointHitsAt } from './brn-drawer-viewport-testing.test';

afterEach(() => {
	restoreKeyboardMocks();
	vi.restoreAllMocks();
});

const origin = { x: 0, y: 0 };

function hits(element: Element): void {
	keyboardRestores.push(pointHitsAt(() => element));
}

function clicksOn(element: Element): MouseEvent[] {
	const clicks: MouseEvent[] = [];
	element.addEventListener('click', (event) => clicks.push(event as MouseEvent));
	return clicks;
}

async function renderField(html: string) {
	const fixture = await renderKeyboard((host) => host.scrollStyle.set(''));
	fillContent(html);
	return fixture;
}

describe('BrnDrawerVirtualKeyboardProvider taps on fields, from Base UI DrawerVirtualKeyboardProvider.test.tsx', () => {
	it('focuses an unfocused keyboard input on touchend without page scroll [drw-206]', async () => {
		await renderField(
			'<input data-testid="input" type="text" style="opacity: 0.5; transform: scale(1); transition: opacity 1s" />',
		);
		const backdrop = need('backdrop');
		const input = need('input');
		const focusSpy = vi.spyOn(input, 'focus');
		const clickEvents = clicksOn(input);
		hits(input);

		touchAt(input, 'touchstart', 12, 34);
		await vi.waitFor(() => expect(backdrop).toHaveAttribute('data-swiping', ''));

		const touchEnd = touchAt(input, 'touchend', 12, 34);
		await Promise.resolve();

		expect(touchEnd.defaultPrevented).toBe(true);
		expect(focusSpy).toHaveBeenCalledWith({ preventScroll: true });
		expect(clickEvents).toHaveLength(1);
		expect(clickEvents[0].clientX).toBe(12);
		expect(clickEvents[0].clientY).toBe(34);
		expect(clickEvents[0].detail).toBe(1);
		expect(input.style.opacity).toBe('0.5');
		expect(input.style.transform).toBe('scale(1)');
		expect(input.style.transition).toBe('opacity 1s');
		await vi.waitFor(() => expect(backdrop).not.toHaveAttribute('data-swiping'));
	});

	it('preserves native taps on picker inputs [drw-207]', async () => {
		await renderField('<input data-testid="input" type="date" />');
		const input = need('input');
		const focusSpy = vi.spyOn(input, 'focus');
		hits(input);

		const touchEnd = tapTouches(input, origin);

		expect(touchEnd.defaultPrevented).toBe(false);
		expect(focusSpy).not.toHaveBeenCalled();
	});

	it('preserves native taps that lift over a neighboring interactive element [drw-208]', async () => {
		await renderField(
			'<input data-testid="input" type="text" /><button data-testid="button" type="button">Action</button>',
		);
		const input = need('input');
		const focusSpy = vi.spyOn(input, 'focus');
		const inputClickEvents = clicksOn(input);
		hits(need('button'));

		const touchEnd = tapTouches(input, origin, { x: 5, y: 5 });

		expect(touchEnd.defaultPrevented).toBe(false);
		expect(focusSpy).not.toHaveBeenCalled();
		expect(inputClickEvents).toHaveLength(0);
	});

	it('resolves the lift point through the shadow root when the drawer renders in one [drw-209]', async () => {
		const host = document.body.appendChild(document.createElement('div'));
		const shadowRoot = host.attachShadow({ mode: 'open' });
		keyboardRestores.push(() => host.remove());
		await renderShadowKeyboard(shadowRoot);
		const input = shadowRoot.querySelector<HTMLInputElement>('[data-testid="input"]');
		const button = shadowRoot.querySelector<HTMLButtonElement>('[data-testid="button"]');
		expect(input).not.toBeNull();
		expect(button).not.toBeNull();
		if (input === null || button === null) return;
		const focusSpy = vi.spyOn(input, 'focus');
		hits(host);
		shadowRoot.elementFromPoint = () => button;

		const touchEnd = tapTouches(input, origin, { x: 5, y: 5 });

		expect(touchEnd.defaultPrevented).toBe(false);
		expect(focusSpy).not.toHaveBeenCalled();
	});

	it('preserves native taps on disabled inputs [drw-210]', async () => {
		await renderField('<input data-testid="input" type="text" disabled />');
		const input = need('input');
		const focusSpy = vi.spyOn(input, 'focus');
		const clickEvents = clicksOn(input);
		hits(input);

		const touchEnd = tapTouches(input, origin);

		expect(touchEnd.defaultPrevented).toBe(false);
		expect(focusSpy).not.toHaveBeenCalled();
		expect(clickEvents).toHaveLength(0);
	});

	it('preserves native taps on disabled textareas [drw-211]', async () => {
		await renderField('<textarea data-testid="input" disabled></textarea>');
		const input = need('input');
		const focusSpy = vi.spyOn(input, 'focus');
		const clickEvents = clicksOn(input);
		hits(input);

		const touchEnd = tapTouches(input, origin);

		expect(touchEnd.defaultPrevented).toBe(false);
		expect(focusSpy).not.toHaveBeenCalled();
		expect(clickEvents).toHaveLength(0);
	});

	it('preserves native taps on a disabled labelled control [drw-212]', async () => {
		await renderField(
			'<label data-testid="label" for="note">Note</label><input data-testid="input" id="note" type="text" disabled />',
		);
		const label = need('label');
		const focusSpy = vi.spyOn(need('input'), 'focus');
		const labelClickEvents = clicksOn(label);
		hits(label);

		const touchEnd = tapTouches(label, { x: 24, y: 48 });

		expect(touchEnd.defaultPrevented).toBe(false);
		expect(focusSpy).not.toHaveBeenCalled();
		expect(labelClickEvents).toHaveLength(0);
	});

	it('focuses a keyboard input with data-brn-swipe-ignore without starting drawer swipe [drw-213]', async () => {
		await renderField('<input data-testid="input" data-brn-swipe-ignore type="text" />');
		const backdrop = need('backdrop');
		const input = need('input');
		const focusSpy = vi.spyOn(input, 'focus');
		hits(input);

		touchAt(input, 'touchstart', 0, 0);
		await Promise.resolve();

		expect(backdrop).not.toHaveAttribute('data-swiping');

		const touchEnd = touchAt(input, 'touchend', 0, 0);

		expect(touchEnd.defaultPrevented).toBe(true);
		expect(focusSpy).toHaveBeenCalledWith({ preventScroll: true });
		expect(backdrop).not.toHaveAttribute('data-swiping');
	});

	it('does not focus a keyboard input on touchend without touchstart [drw-214]', async () => {
		await renderField('<input data-testid="input" type="text" />');
		const input = need('input');
		const focusSpy = vi.spyOn(input, 'focus');
		hits(input);

		const touchEnd = touchAt(input, 'touchend', 0, 0);

		expect(touchEnd.defaultPrevented).toBe(false);
		expect(focusSpy).not.toHaveBeenCalled();
	});

	it('does not focus a keyboard input after touchcancel [drw-215]', async () => {
		await renderField('<input data-testid="input" type="text" />');
		const input = need('input');
		const focusSpy = vi.spyOn(input, 'focus');
		hits(input);

		touchAt(input, 'touchstart', 0, 0);
		touchAt(input, 'touchcancel', 0, 0);
		const touchEnd = touchAt(input, 'touchend', 0, 0);

		expect(touchEnd.defaultPrevented).toBe(false);
		expect(focusSpy).not.toHaveBeenCalled();
	});

	it('does not focus a keyboard input while a nested drawer is open [drw-216]', async () => {
		await renderNestedKeyboard();
		const input = need('input');
		const parentPopup = need('parent-popup');
		const focusSpy = vi.spyOn(input, 'focus');
		hits(input);

		await vi.waitFor(() => expect(parentPopup).toHaveAttribute('data-nested-drawer-open', ''));

		const touchEnd = tapTouches(input, origin);

		expect(touchEnd.defaultPrevented).toBe(false);
		expect(focusSpy).not.toHaveBeenCalled();
	});

	it('preserves native taps on an already-focused keyboard input [drw-217]', async () => {
		keyboardAt(500);
		await renderField('<input data-testid="input" type="text" />');
		const input = need('input');
		input.focus();
		const focusSpy = vi.spyOn(input, 'focus');
		hits(input);

		const touchEnd = tapTouches(input, origin);

		expect(touchEnd.defaultPrevented).toBe(false);
		expect(focusSpy).not.toHaveBeenCalled();
	});

	it('refocuses an already-focused keyboard input when the keyboard viewport is closed [drw-218]', async () => {
		keyboardAt(800);
		await renderField('<input data-testid="input" type="text" />');
		const input = need('input');
		input.focus();
		const focusSpy = vi.spyOn(input, 'focus');
		const blurSpy = vi.spyOn(input, 'blur');
		hits(input);

		const touchEnd = tapTouches(input, origin);

		expect(touchEnd.defaultPrevented).toBe(true);
		expect(blurSpy).toHaveBeenCalledTimes(1);
		expect(focusSpy).toHaveBeenCalledTimes(2);
		expect(focusSpy).toHaveBeenLastCalledWith({ preventScroll: true });
		expect(input).toHaveFocus();
	});

	it('preserves native taps on an already-focused keyboard input on Android when no keyboard is detected [drw-219]', async () => {
		keyboardRestores.push(mockAndroid());
		keyboardAt(500, 500);
		await renderField('<input data-testid="input" type="text" />');
		const input = need('input');
		input.focus();
		const focusSpy = vi.spyOn(input, 'focus');
		const blurSpy = vi.spyOn(input, 'blur');
		hits(input);

		const touchEnd = tapTouches(input, origin);

		expect(touchEnd.defaultPrevented).toBe(false);
		expect(blurSpy).not.toHaveBeenCalled();
		expect(focusSpy).not.toHaveBeenCalled();
		expect(input).toHaveFocus();
	});

	it('refocuses a tapped input after focus moves from another input while the keyboard is closed [drw-220]', async () => {
		keyboardAt(800);
		await renderField('<input data-testid="first" type="text" /><input data-testid="second" type="text" />');
		const first = need('first');
		const second = need('second');
		first.focus();
		const onFocus = vi.fn();
		second.addEventListener('focus', onFocus);
		const focusedDuringCall: boolean[] = [];
		const focus = HTMLElement.prototype.focus;
		const focusSpy = vi.spyOn(second, 'focus').mockImplementation(function (this: HTMLElement, options?: FocusOptions) {
			focusedDuringCall.push(document.activeElement === second);
			focus.call(this, options);
		});
		hits(second);

		const touchEnd = tapTouches(second, origin);

		expect(touchEnd.defaultPrevented).toBe(true);
		expect(focusedDuringCall).toEqual([false, true]);
		expect(focusSpy).toHaveBeenLastCalledWith({ preventScroll: true });
		expect(onFocus).toHaveBeenCalledTimes(1);
		expect(second).toHaveFocus();
	});

	it('keeps serving its own drawer when a nested drawer renders its viewport', async () => {
		const visualViewport = keyboardAt(800);
		await renderNestedKeyboard();
		const input = need('input');

		input.focus();
		visualViewport.resize(500);
		await flushAnimationFrames(3);

		expect(need('viewport').style.getPropertyValue('--drawer-keyboard-inset')).toBe('0px');
		expect(need('nested-viewport').style.getPropertyValue('--drawer-keyboard-inset')).toBe('');
	});
});
