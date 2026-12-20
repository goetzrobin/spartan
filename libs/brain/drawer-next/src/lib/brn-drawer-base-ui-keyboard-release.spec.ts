import {
	fakeRect,
	fakeScrollSize,
	fillContent,
	flushAnimationFrames,
	inset,
	keyboardAt,
	renderKeyboard,
	restoreKeyboardMocks,
} from './brn-drawer-keyboard-testing.test';
import { need, settle } from './brn-drawer-testing.test';
import { firePointerAt } from './brn-drawer-viewport-testing.test';

afterEach(() => {
	restoreKeyboardMocks();
	vi.restoreAllMocks();
});

describe('BrnDrawerVirtualKeyboardProvider releasing the keyboard, from Base UI DrawerVirtualKeyboardProvider.test.tsx', () => {
	it('captures focusin targets through a shadow root [drw-199]', async () => {
		const visualViewport = keyboardAt(800);
		await renderKeyboard((host) => host.scrollStyle.set(''));
		fillContent('<div data-testid="host"></div>');
		const shadowRoot = need('host').attachShadow({ mode: 'open' });
		const input = document.createElement('input');
		input.type = 'text';
		shadowRoot.append(input);

		input.focus();
		visualViewport.resize(500);

		await vi.waitFor(() => expect(inset()).toBe('300px'));
	});

	it('keeps the keyboard inset when focus moves directly to another keyboard input [drw-200]', async () => {
		const visualViewport = keyboardAt(800);
		await renderKeyboard((host) => host.scrollStyle.set(''));
		fillContent('<div><input data-testid="input-a" type="text" /><input data-testid="input-b" type="text" /></div>');
		const inputA = need('input-a');
		const inputB = need('input-b');

		inputA.focus();
		visualViewport.resize(500);
		await vi.waitFor(() => expect(inset()).toBe('300px'));

		inputA.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: inputB }));

		await vi.waitFor(() => expect(inset()).toBe('300px'));
	});

	it('does not add keyboard scroll slack by default [drw-201]', async () => {
		const visualViewport = keyboardAt(800);
		await renderKeyboard((host) => {
			host.provider.set(false);
			host.scrollStyle.set('height: 420px; overflow-y: auto; padding-bottom: 20px');
		});
		const scroll = need('scroll');

		need('input').focus();
		scroll.scrollTop = 0;
		visualViewport.resize(500);
		await flushAnimationFrames(3);

		await vi.waitFor(() => expect(scroll.style.paddingBottom).toBe('20px'));
		await vi.waitFor(() => expect(scroll.style.scrollPaddingBottom).toBe(''));
		await vi.waitFor(() => expect(scroll.scrollTop).toBe(0));
	});

	it('restores keyboard scroll slack when the drawer closes [drw-202]', async () => {
		const visualViewport = keyboardAt(800);
		const fixture = await renderKeyboard();
		const scroll = need('scroll');
		const input = need('input');
		fakeScrollSize(scroll, 420, 1200);
		fakeRect(scroll, 300, 420);
		fakeRect(input, 650, 40);

		input.focus();
		visualViewport.resize(500);

		await vi.waitFor(() => expect(Number.parseFloat(scroll.style.paddingBottom)).toBeGreaterThan(20));
		await vi.waitFor(() => expect(scroll.style.overflowAnchor).toBe('none'));

		fixture.componentInstance.open.set(false);
		fixture.detectChanges();

		await vi.waitFor(() => expect(scroll.style.paddingBottom).toBe('20px'));
		await vi.waitFor(() => expect(scroll.style.scrollPaddingBottom).toBe(''));
		await vi.waitFor(() => expect(scroll.style.overflowAnchor).toBe('auto'));
	});

	it.each([false, true])(
		'releases keyboard inset and scroll slack after focus leaves the field (pointerdown: %s) [drw-203]',
		async (pointerDown) => {
			const visualViewport = keyboardAt(800);
			await renderKeyboard((host) => host.scrollStyle.set('height: 420px; overflow-y: auto; padding-bottom: 20px'));
			const scroll = fillContent(
				'<input data-testid="input" type="text" /><div style="height: 900px"></div>' +
					'<button data-testid="item" type="button"></button>',
			);
			const input = need('input');
			const item = need('item');
			fakeRect(scroll, 300, 420);

			input.focus();
			visualViewport.resize(500);
			await vi.waitFor(() => expect(Number.parseFloat(scroll.style.paddingBottom)).toBeGreaterThan(20));

			scroll.scrollTop = scroll.scrollHeight;
			const scrollTop = scroll.scrollTop;
			const paddingBottom = scroll.style.paddingBottom;
			const insetBefore = inset();

			if (pointerDown) {
				window.addEventListener('pointerdown', () => item.focus(), { capture: true, once: true });
				firePointerAt(item, 'pointerdown', { x: 0, y: 0 });
			} else {
				item.focus();
			}

			expect(scroll.style.paddingBottom).toBe(paddingBottom);
			expect(scroll.scrollTop).toBe(scrollTop);
			expect(inset()).toBe(insetBefore);

			await flushAnimationFrames(1);

			expect(scroll.style.paddingBottom).toBe('20px');
			expect(inset()).toBe('0px');
		},
	);

	it('activates an item on the first tap while the keyboard is open [drw-204]', async () => {
		const visualViewport = keyboardAt(800);
		const onClick = vi.fn();
		const fixture = await renderKeyboard((host) => {
			host.scrollStyle.set('');
			host.popupStyle.set('position: fixed; left: 0; top: calc(360px - var(--drawer-keyboard-inset, 0px))');
		});
		fillContent(
			'<input data-testid="input" type="text" />' +
				'<button data-testid="item" type="button" style="display: block; width: 200px; height: 40px">Select item</button>',
		);
		await settle(fixture);
		const item = need('item');
		item.addEventListener('click', onClick);

		need('input').focus();
		visualViewport.resize(500);
		await vi.waitFor(() => expect(inset()).toBe('300px'));

		const itemRect = item.getBoundingClientRect();
		const x = itemRect.left + itemRect.width / 2;
		const y = itemRect.top + itemRect.height / 2;

		item.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
		item.focus();
		const target = document.elementFromPoint(x, y);
		if (target === null) throw new Error('Nothing is rendered at the tap point.');
		target.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true }));
		target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));

		expect(onClick).toHaveBeenCalledTimes(1);
		await vi.waitFor(() => expect(inset()).toBe('0px'));
	});

	it('does not add keyboard scroll slack while pinch-zoomed [drw-205]', async () => {
		const visualViewport = keyboardAt(800);
		await renderKeyboard((host) => host.scrollStyle.set('height: 420px; overflow-y: auto; padding-bottom: 20px'));
		const scroll = need('scroll');

		need('input').focus();
		scroll.scrollTop = 0;
		visualViewport.setScale(1.5);
		visualViewport.resize(500);
		await flushAnimationFrames(3);

		await vi.waitFor(() => expect(scroll.style.paddingBottom).toBe('20px'));
		await vi.waitFor(() => expect(scroll.style.scrollPaddingBottom).toBe(''));
		await vi.waitFor(() => expect(scroll.scrollTop).toBe(0));
	});
});
