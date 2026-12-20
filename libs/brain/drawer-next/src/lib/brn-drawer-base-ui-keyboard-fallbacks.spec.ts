import { brnTouch } from '@spartan-ng/brain/testing';
import {
	fakeRectFrom,
	fakeScrollSize,
	fillContent,
	flushAnimationFrames,
	inset,
	keyboardAt,
	keyboardRestores,
	removeVisualViewport,
	renderKeyboard,
	restoreKeyboardMocks,
	tapTouches,
	touchAt,
	touchEvent,
} from './brn-drawer-keyboard-testing.test';
import { addStyles, need, settle } from './brn-drawer-testing.test';
import { pointHitsAt } from './brn-drawer-viewport-testing.test';

afterEach(() => {
	restoreKeyboardMocks();
	vi.restoreAllMocks();
});

function hitsWith(hit: (x: number, y: number) => Element | null): void {
	keyboardRestores.push(pointHitsAt(hit));
}

async function renderField(html: string) {
	const fixture = await renderKeyboard((host) => {
		host.scrollStyle.set('');
		host.initialFocus.set(false);
	});
	fillContent(html);
	return fixture;
}

describe('BrnDrawerVirtualKeyboardProvider scroll containers and tap fallbacks, from Base UI DrawerVirtualKeyboardProvider.test.tsx', () => {
	it('restores the previous scroll slack when focus moves to a different scroll container [drw-242]', async () => {
		const visualViewport = keyboardAt(800);
		await renderField(
			'<div data-testid="scroll1" style="height: 200px; overflow-y: auto; padding-bottom: 10px">' +
				'<div style="height: 600px"></div><input data-testid="input1" type="text" /></div>' +
				'<div data-testid="scroll2" style="height: 200px; overflow-y: auto; padding-bottom: 10px">' +
				'<div style="height: 600px"></div><input data-testid="input2" type="text" /></div>',
		);
		const scroll1 = need('scroll1');
		const scroll2 = need('scroll2');
		const input1 = need('input1');
		const input2 = need('input2');
		const rectFor = (top: number) => () => new DOMRect(0, top, 320, 40);
		for (const scroll of [scroll1, scroll2]) fakeScrollSize(scroll, 200, 800);
		fakeRectFrom(scroll1, rectFor(520));
		fakeRectFrom(scroll2, rectFor(560));
		fakeRectFrom(input1, rectFor(540));
		fakeRectFrom(input2, rectFor(580));

		input1.focus();
		visualViewport.resize(500);

		await vi.waitFor(() => expect(Number.parseFloat(scroll1.style.paddingBottom)).toBeGreaterThan(10));

		input2.focus();

		await vi.waitFor(() => expect(Number.parseFloat(scroll2.style.paddingBottom)).toBeGreaterThan(10));
		expect(scroll1.style.paddingBottom).toBe('10px');
		expect(scroll1.style.overflowAnchor).toBe('');
	});

	it('does not steal a tap that lands on an interactive element near a keyboard input [drw-243]', async () => {
		await renderField(
			'<input data-testid="input" type="text" /><button data-testid="clear" type="button">Clear</button>',
		);
		const input = need('input');
		const clear = need('clear');
		const focusSpy = vi.spyOn(input, 'focus');
		hitsWith((x, y) => (x === 0 && y === 0 ? clear : input));

		const touchEnd = tapTouches(clear, { x: 0, y: 0 });

		expect(touchEnd.defaultPrevented).toBe(false);
		expect(focusSpy).not.toHaveBeenCalled();
	});

	it('preserves native taps on keyboard inputs while pinch-zoomed [drw-244]', async () => {
		const visualViewport = keyboardAt(800);
		await renderField('<input data-testid="input" type="text" />');
		const input = need('input');
		const focusSpy = vi.spyOn(input, 'focus');
		hitsWith(() => input);

		visualViewport.setScale(1.5);

		const touchEnd = tapTouches(input, { x: 0, y: 0 });

		expect(touchEnd.defaultPrevented).toBe(false);
		expect(focusSpy).not.toHaveBeenCalled();
	});

	it('restores slack from a removed scroll container before adjusting a new one [drw-245]', async () => {
		const visualViewport = keyboardAt(500);
		await renderField(
			'<div data-testid="scroll1" style="overflow-y: auto; padding-bottom: 10px"><input data-testid="input1" type="text" /></div>' +
				'<div data-testid="scroll2" style="overflow-y: auto"><input data-testid="input2" type="text" /></div>',
		);
		const scroll1 = need('scroll1');
		const scroll2 = need('scroll2');
		const input1 = need('input1');
		const input2 = need('input2');
		for (const scroll of [scroll1, scroll2]) {
			fakeScrollSize(scroll, 200, 800);
			fakeRectFrom(scroll, () => new DOMRect(0, 300, 320, 400));
		}
		fakeRectFrom(input1, () => new DOMRect(0, 620, 320, 40));
		fakeRectFrom(input2, () => new DOMRect(0, 620, 320, 40));

		input1.focus();
		visualViewport.resize(500);
		await vi.waitFor(() => expect(Number.parseFloat(scroll1.style.paddingBottom)).toBeGreaterThan(10));

		Object.defineProperty(scroll1, 'isConnected', { configurable: true, value: false });
		input2.focus();

		await vi.waitFor(() => expect(Number.parseFloat(scroll2.style.paddingBottom)).toBeGreaterThan(0));
		expect(scroll1.style.paddingBottom).toBe('10px');
		expect(scroll1.style.overflowAnchor).toBe('');
	});

	it('clears inset and slack when the focused field is removed [drw-246]', async () => {
		const visualViewport = keyboardAt(500);
		await renderField(
			'<div data-testid="scroll1" style="overflow-y: auto; padding-bottom: 10px"><input data-testid="input" type="text" /></div>',
		);
		const viewport = need('viewport');
		const scroll = need('scroll1');
		const input = need('input');
		fakeScrollSize(scroll, 200, 800);
		fakeRectFrom(scroll, () => new DOMRect(0, 300, 320, 400));
		fakeRectFrom(input, () => new DOMRect(0, 620, 320, 40));

		input.focus();
		visualViewport.resize(500);
		await vi.waitFor(() => expect(Number.parseFloat(scroll.style.paddingBottom)).toBeGreaterThan(10));

		const nativeContains = viewport.contains.bind(viewport);
		viewport.contains = (candidate) => (candidate === input ? false : nativeContains(candidate));
		visualViewport.resize(490);
		await flushAnimationFrames(2);

		expect(inset()).toBe('0px');
		expect(scroll.style.paddingBottom).toBe('10px');
	});

	it('captures an initially focused input without attempting an unnecessary page restore [drw-247]', async () => {
		keyboardAt(500);
		const scrollToSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
		await renderKeyboard((host) => {
			host.modal.set(true);
			host.scrollStyle.set('');
			host.initialFocus.set(() => document.querySelector<HTMLElement>('[data-testid="input"]'));
		});

		expect(need('input')).toHaveFocus();
		await vi.waitFor(() => expect(inset()).toBe('300px'));
		expect(scrollToSpy).not.toHaveBeenCalled();
	});

	it('ignores a directly captured touch target while a closed drawer remains mounted [drw-248]', async () => {
		const fixture = await renderKeyboard((host) => {
			host.keepMounted.set(true);
			host.scrollStyle.set('');
			host.initialFocus.set(false);
		});
		fillContent('<input data-testid="input" type="text" />');
		const input = need('input');
		hitsWith(() => input);
		keyboardRestores.push(
			addStyles(
				'[data-testid="viewport"], [data-testid="popup"] { display: block !important; visibility: visible !important; }',
			),
		);

		fixture.componentInstance.open.set(false);
		await settle(fixture);
		await vi.waitFor(() => expect(need('popup')).toHaveAttribute('data-closed', ''));

		touchAt(input, 'touchstart', 0, 0);
		input.dispatchEvent(touchEvent('touchmove', [], []));
		touchAt(input, 'touchend', 0, 0);

		expect(input).not.toHaveFocus();
	});

	it('does not focus a lift-point target outside the drawer [drw-249]', async () => {
		const outside = document.body.appendChild(document.createElement('input'));
		outside.type = 'text';
		keyboardRestores.push(() => outside.remove());
		await renderField('<input data-testid="inside" type="text" />');
		const inside = need('inside');
		hitsWith(() => outside);

		tapTouches(inside, { x: 0, y: 0 });

		expect(inside).not.toHaveFocus();
		expect(outside).not.toHaveFocus();
	});

	it('falls back to the touch target when point lookup misses [drw-250]', async () => {
		await renderField('<input data-testid="input" type="text" />');
		const input = need('input');
		hitsWith(() => null);

		const touchEnd = tapTouches(input, { x: 0, y: 0 });

		expect(touchEnd.defaultPrevented).toBe(true);
		expect(input).toHaveFocus();
	});

	it('uses the remaining touch and MouseEvent fallback for keyboard taps [drw-251]', async () => {
		await renderField('<input data-testid="input" type="text" />');
		const input = need('input');
		hitsWith(() => null);
		const pointerEvent = Object.getOwnPropertyDescriptor(window, 'PointerEvent');
		Object.defineProperty(window, 'PointerEvent', { configurable: true, value: undefined });
		keyboardRestores.push(() => {
			if (pointerEvent !== undefined) Object.defineProperty(window, 'PointerEvent', pointerEvent);
		});

		touchAt(input, 'touchstart', 10, 20);
		const touch = brnTouch({ identifier: 1, target: input, clientX: 10, clientY: 20 });
		const touchEnd = touchEvent('touchend', [], [touch]);
		input.dispatchEvent(touchEnd);

		expect(touchEnd.defaultPrevented).toBe(true);
		expect(input).toHaveFocus();
	});

	it('ignores a keyboard tap whose native target is not an element [drw-252]', async () => {
		await renderField('<input data-testid="input" type="text" />');
		const input = need('input');
		hitsWith(() => null);

		touchAt(input, 'touchstart', 10, 20);
		const touch = brnTouch({ identifier: 1, target: input, clientX: 10, clientY: 20 });
		const touchEnd = touchEvent('touchend', [touch], []);
		touchEnd.composedPath = () => [window];
		input.dispatchEvent(touchEnd);

		expect(touchEnd.defaultPrevented).toBe(false);
		expect(input).not.toHaveFocus();
	});

	it('ignores touchend without a lift coordinate [drw-253]', async () => {
		await renderField('<input data-testid="input" type="text" />');
		const input = need('input');

		touchAt(input, 'touchstart', 10, 20);
		input.dispatchEvent(touchEvent('touchend', [], []));
		await Promise.resolve();

		expect(input).not.toHaveFocus();
	});

	it('does not align inputs when visualViewport is unavailable [drw-254]', async () => {
		keyboardRestores.push(removeVisualViewport());
		await renderField('<input data-testid="input" type="text" />');

		need('input').focus();
		await flushAnimationFrames(2);

		expect(inset()).toBe('0px');
	});
});
