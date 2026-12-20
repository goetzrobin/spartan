import {
	fillContent,
	keyboardRestores,
	renderKeyboard,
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

async function renderField(html: string, initialFocus = true) {
	const fixture = await renderKeyboard((host) => {
		host.scrollStyle.set('');
		host.initialFocus.set(initialFocus);
	});
	fillContent(html);
	return fixture;
}

describe('BrnDrawerVirtualKeyboardProvider labels and editing hosts, from Base UI DrawerVirtualKeyboardProvider.test.tsx', () => {
	it.each(['explicit', 'implicit'])(
		'preserves preventScroll after activating an %s label with no input focused [drw-236]',
		async (association) => {
			const field = '<input data-testid="input" id="note" type="text" />';
			await renderField(
				association === 'explicit'
					? `<label data-testid="label" for="note"><span data-testid="label-text">Note</span></label>${field}`
					: `<label data-testid="label"><span data-testid="label-text">Note</span>${field}</label>`,
				false,
			);
			const label = need('label');
			const input = need('input');
			const labelText = need('label-text');
			expect(input).not.toHaveFocus();
			const focusSpy = vi.spyOn(input, 'focus');
			const onFocus = vi.fn();
			const onBlur = vi.fn();
			input.addEventListener('focus', onFocus);
			input.addEventListener('blur', onBlur);
			const inputClickEvents: MouseEvent[] = [];
			const activation = { focusCalls: 0 };
			input.addEventListener('click', (clickEvent) => {
				inputClickEvents.push(clickEvent);
				activation.focusCalls = focusSpy.mock.calls.length;
			});
			const labelClickEvents: MouseEvent[] = [];
			label.addEventListener('click', (clickEvent) => {
				if (clickEvent.target === labelText) labelClickEvents.push(clickEvent);
			});
			hits(labelText);

			const touchEnd = tapTouches(labelText, { x: 24, y: 48 });

			expect(touchEnd.defaultPrevented).toBe(true);
			expect(focusSpy).toHaveBeenCalledWith({ preventScroll: true });
			expect(labelClickEvents).toHaveLength(1);
			expect(labelClickEvents[0]?.clientX).toBe(24);
			expect(labelClickEvents[0]?.clientY).toBe(48);
			expect(labelClickEvents[0]?.detail).toBe(1);
			expect(labelClickEvents[0]?.defaultPrevented).toBe(false);
			expect(inputClickEvents).toHaveLength(1);
			expect(activation.focusCalls).toBe(1);
			expect(focusSpy).toHaveBeenCalledTimes(2);
			expect(focusSpy).toHaveBeenLastCalledWith({ preventScroll: true });
			expect(onFocus).toHaveBeenCalledTimes(1);
			expect(onBlur).not.toHaveBeenCalled();
			expect(input).toHaveFocus();
		},
	);

	it('preserves a focus change from a label click handler [drw-237]', async () => {
		await renderField(
			'<label data-testid="label" for="note">Note</label><input data-testid="input" id="note" />' +
				'<button data-testid="other" type="button">Other</button>',
			false,
		);
		const label = need('label');
		const input = need('input');
		const other = need('other');
		label.addEventListener('click', (event) => {
			event.preventDefault();
			other.focus();
		});
		const focusSpy = vi.spyOn(input, 'focus');
		hits(label);

		tapTouches(label, { x: 24, y: 48 });

		expect(other).toHaveFocus();
		expect(focusSpy).toHaveBeenCalledTimes(1);
	});

	it('focuses a contentEditable element on touchend [drw-238]', async () => {
		await renderField('<div data-testid="editor" contenteditable="true">Edit me</div>');
		const editor = need('editor');
		const focusSpy = vi.spyOn(editor, 'focus');
		hits(editor);

		const touchEnd = tapTouches(editor, origin);

		expect(touchEnd.defaultPrevented).toBe(true);
		expect(focusSpy).toHaveBeenCalledWith({ preventScroll: true });
	});

	it('focuses the editing host when tapping a nested element inside a contentEditable [drw-239]', async () => {
		await renderField(
			'<div data-testid="editor" contenteditable="true"><span data-testid="inner">Edit me</span></div>',
		);
		const editor = need('editor');
		const inner = need('inner');
		hits(inner);

		const touchEnd = tapTouches(inner, origin);

		expect(touchEnd.defaultPrevented).toBe(true);
		expect(editor).toHaveFocus();
	});

	it('probes nearby points to resolve a keyboard input retargeted on touchend [drw-240]', async () => {
		await renderField(
			'<div data-testid="wrapper" style="padding: 20px"><input data-testid="input" type="text" /></div>',
		);
		const wrapper = need('wrapper');
		const input = need('input');
		const focusSpy = vi.spyOn(input, 'focus');
		keyboardRestores.push(pointHitsAt((_x, y) => (y === 16 ? input : wrapper)));

		const touchEnd = tapTouches(wrapper, origin);

		expect(touchEnd.defaultPrevented).toBe(true);
		expect(focusSpy).toHaveBeenCalledWith({ preventScroll: true });
	});

	it('does not focus a keyboard input when the touch moves past the tap threshold [drw-241]', async () => {
		await renderField('<input data-testid="input" type="text" />');
		const input = need('input');
		const focusSpy = vi.spyOn(input, 'focus');
		hits(input);

		touchAt(input, 'touchstart', 0, 0);
		touchAt(input, 'touchmove', 0, 80);
		const touchEnd = touchAt(input, 'touchend', 0, 80);

		expect(touchEnd.defaultPrevented).toBe(false);
		expect(focusSpy).not.toHaveBeenCalled();

		touchAt(input, 'touchstart', 0, 0);
		touchAt(input, 'touchmove', 0, 5);
		const shortMoveTouchEnd = touchAt(input, 'touchend', 0, 5);

		expect(shortMoveTouchEnd.defaultPrevented).toBe(true);
		expect(input).toHaveFocus();
	});
});
