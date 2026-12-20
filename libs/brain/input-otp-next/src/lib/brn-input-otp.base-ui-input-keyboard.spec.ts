import { provideBrnTextDirection } from '@spartan-ng/brain/core';
import { fireEvent, render, screen } from '@testing-library/angular';
import { userEvent } from 'vitest/browser';
import {
	modifierKeys,
	otpImports,
	otpTemplate,
	pasteText,
	pasteWithError,
	renderOtp,
	slotValues,
	textboxes,
} from './testing/brn-input-otp-testing.test';

const rtl = [provideBrnTextDirection('rtl')];

describe('BrnInputOtpInput, Base UI OTPFieldInput: keyboard and paste', () => {
	it('moves focus with arrow keys [otp-4]', async () => {
		await renderOtp('defaultValue="12"');
		const inputs = textboxes();
		inputs[1].focus();
		fireEvent.keyDown(inputs[1], { key: 'ArrowRight' });
		expect(document.activeElement).toBe(inputs[2]);
		fireEvent.keyDown(inputs[2], { key: 'ArrowLeft' });
		expect(document.activeElement).toBe(inputs[1]);
	});

	it('moves focus with arrow keys in RTL [otp-5]', async () => {
		await renderOtp('defaultValue="12"', {}, rtl);
		const inputs = textboxes();
		inputs[1].focus();
		fireEvent.keyDown(inputs[1], { key: 'ArrowLeft' });
		expect(document.activeElement).toBe(inputs[2]);
		fireEvent.keyDown(inputs[2], { key: 'ArrowRight' });
		expect(document.activeElement).toBe(inputs[1]);
	});

	it.each([
		['ArrowUp', 0],
		['ArrowDown', 4],
	] as const)('moves focus to the field boundary with %s [otp-20]', async (key, target) => {
		await renderOtp('defaultValue="1234"');
		const inputs = textboxes();
		inputs[1].focus();
		expect(fireEvent.keyDown(inputs[1], { key })).toBe(false);
		expect(inputs[target]).toHaveFocus();
	});

	it('stops propagation when ArrowDown moves focus to the empty end slot [otp-21]', async () => {
		const keydown = vi.fn();
		await render(`<div (keydown)="keydown()">${otpTemplate('defaultValue="1234"')}</div>`, {
			imports: otpImports,
			componentProperties: { keydown },
		});
		const inputs = textboxes();
		inputs[1].focus();
		expect(fireEvent.keyDown(inputs[1], { key: 'ArrowDown' })).toBe(false);
		expect(keydown).not.toHaveBeenCalled();
		expect(inputs[4]).toHaveFocus();
	});

	it('keeps focus on the empty end slot with ArrowDown [otp-22]', async () => {
		await renderOtp('defaultValue="12"');
		const inputs = textboxes();
		inputs[2].focus();
		expect(fireEvent.keyDown(inputs[2], { key: 'ArrowDown' })).toBe(false);
		expect(inputs[2]).toHaveFocus();
	});

	it('keeps focus on the final slot with ArrowDown when the value is complete [otp-23]', async () => {
		await renderOtp('defaultValue="123456"');
		const inputs = textboxes();
		inputs[5].focus();
		expect(fireEvent.keyDown(inputs[5], { key: 'ArrowDown' })).toBe(false);
		expect(inputs[5]).toHaveFocus();
	});

	it('moves focus to the first slot with Home [otp-25]', async () => {
		await renderOtp('defaultValue="1234"');
		const inputs = textboxes();
		inputs[3].focus();
		fireEvent.keyDown(inputs[3], { key: 'Home' });
		expect(document.activeElement).toBe(inputs[0]);
	});

	it('moves focus to the empty end slot with End [otp-26]', async () => {
		await renderOtp('defaultValue="1234"');
		const inputs = textboxes();
		inputs[0].focus();
		fireEvent.keyDown(inputs[0], { key: 'End' });
		expect(document.activeElement).toBe(inputs[4]);
	});

	it.each(modifierKeys)('moves focus to the field boundaries with %s + arrow keys [otp-27]', async (_, modifier) => {
		await renderOtp('defaultValue="1234"');
		const inputs = textboxes();
		inputs[2].focus();
		fireEvent.keyDown(inputs[2], { key: 'ArrowLeft', ...modifier });
		expect(document.activeElement).toBe(inputs[0]);
		fireEvent.keyDown(inputs[0], { key: 'ArrowRight', ...modifier });
		expect(document.activeElement).toBe(inputs[4]);
	});

	it.each(modifierKeys)(
		'moves focus to the field boundaries with %s + arrow keys in RTL [otp-28]',
		async (_, modifier) => {
			await renderOtp('defaultValue="1234"', {}, rtl);
			const inputs = textboxes();
			inputs[2].focus();
			fireEvent.keyDown(inputs[2], { key: 'ArrowLeft', ...modifier });
			expect(document.activeElement).toBe(inputs[4]);
			fireEvent.keyDown(inputs[4], { key: 'ArrowRight', ...modifier });
			expect(document.activeElement).toBe(inputs[0]);
		},
	);

	it('keeps arrow and home/end navigation working in readonly mode [otp-29]', async () => {
		await renderOtp('defaultValue="1234" readonly');
		const inputs = textboxes();
		inputs[1].focus();
		fireEvent.keyDown(inputs[1], { key: 'ArrowRight' });
		expect(document.activeElement).toBe(inputs[2]);
		fireEvent.keyDown(inputs[2], { key: 'Home' });
		expect(document.activeElement).toBe(inputs[0]);
		fireEvent.keyDown(inputs[0], { key: 'End' });
		expect(document.activeElement).toBe(inputs[4]);
		fireEvent.keyDown(inputs[4], { key: 'ArrowUp' });
		expect(document.activeElement).toBe(inputs[0]);
		fireEvent.keyDown(inputs[0], { key: 'ArrowDown' });
		expect(document.activeElement).toBe(inputs[4]);
	});

	it('leaves vertical arrow navigation unhandled in disabled mode [otp-30]', async () => {
		const keydown = vi.fn();
		await render(`<div (keydown)="keydown()">${otpTemplate('defaultValue="12" disabled')}</div>`, {
			imports: otpImports,
			componentProperties: { keydown },
		});
		const inputs = textboxes();
		const up = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'ArrowUp' });
		const down = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'ArrowDown' });
		expect(inputs[1].dispatchEvent(up)).toBe(true);
		expect(inputs[1].dispatchEvent(down)).toBe(true);
		expect(keydown).toHaveBeenCalledTimes(2);
	});

	it('blocks Delete and Backspace from changing the value in readonly mode [otp-31]', async () => {
		await renderOtp('defaultValue="1234" readonly');
		const inputs = textboxes();
		inputs[1].focus();
		fireEvent.keyDown(inputs[1], { key: 'Delete' });
		expect(slotValues()).toEqual(['1', '2', '3', '4', '', '']);
		expect(document.activeElement).toBe(inputs[1]);
		fireEvent.keyDown(inputs[1], { key: 'Backspace' });
		expect(slotValues()).toEqual(['1', '2', '3', '4', '', '']);
		expect(document.activeElement).toBe(inputs[1]);
	});

	it('blocks paste from changing the value in readonly mode [otp-32]', async () => {
		await renderOtp('defaultValue="1234" readonly');
		const inputs = textboxes();
		inputs[1].focus();
		pasteText(inputs[1], '99');
		expect(slotValues()).toEqual(['1', '2', '3', '4', '', '']);
		expect(document.activeElement).toBe(inputs[1]);
	});

	it('warns in development when clipboard text cannot be read during paste handling [otp-33]', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		try {
			await renderOtp('defaultValue="12"');
			const inputs = textboxes();
			inputs[1].focus();
			pasteWithError(inputs[1], new DOMException('Blocked', 'SecurityError'));
			expect(slotValues()).toEqual(['1', '2', '', '', '', '']);
			expect(warn).toHaveBeenCalledTimes(1);
			expect(warn.mock.calls[0]?.[0]).toContain(
				'BrnInputOtpInput could not read clipboard text during paste handling.',
			);
		} finally {
			warn.mockRestore();
		}
	});

	it('ignores a paste event when clipboard text is unavailable [otp-34]', async () => {
		await renderOtp('defaultValue="12"');
		const paste = new Event('paste', { bubbles: true, cancelable: true });
		expect(textboxes()[1].dispatchEvent(paste)).toBe(false);
		expect(slotValues()).toEqual(['1', '2', '', '', '', '']);
	});

	it('allows tabbing out of the field from the active slot [otp-35]', async () => {
		await render(`${otpTemplate()}<button type="button">Next</button>`, { imports: otpImports });
		const inputs = textboxes();
		inputs[0].focus();
		fireEvent.input(inputs[0], { target: { value: '1' } });
		expect(document.activeElement).toBe(inputs[1]);
		await userEvent.tab();
		expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Next' }));
	});

	it('deletes the current character and moves focus to the previous slot on backspace [otp-36]', async () => {
		await renderOtp('defaultValue="1234"');
		const inputs = textboxes();
		inputs[1].focus();
		fireEvent.keyDown(inputs[1], { key: 'Backspace' });
		expect(slotValues()).toEqual(['1', '3', '4', '', '', '']);
		expect(document.activeElement).toBe(inputs[0]);
	});

	it('deletes the previous filled slot when backspacing on an empty non-first slot [otp-37]', async () => {
		await renderOtp('defaultValue="12"');
		const inputs = textboxes();
		inputs[2].focus();
		fireEvent.keyDown(inputs[2], { key: 'Backspace' });
		expect(slotValues()).toEqual(['1', '', '', '', '', '']);
		expect(document.activeElement).toBe(inputs[1]);
	});

	it.each(modifierKeys)('clears all slots with %s + Backspace [otp-38]', async (_, modifier) => {
		await renderOtp('defaultValue="1234"');
		const inputs = textboxes();
		inputs[2].focus();
		fireEvent.keyDown(inputs[2], { key: 'Backspace', ...modifier });
		expect(slotValues()).toEqual(['', '', '', '', '', '']);
		expect(document.activeElement).toBe(inputs[0]);
	});

	it('keeps focus in place when backspace is canceled [otp-39]', async () => {
		await renderOtp('defaultValue="1234" (valueChangeDetails)="$event.cancel()"');
		const inputs = textboxes();
		inputs[1].focus();
		fireEvent.keyDown(inputs[1], { key: 'Backspace' });
		expect(slotValues()).toEqual(['1', '2', '3', '4', '', '']);
		expect(document.activeElement).toBe(inputs[1]);
	});

	it('deletes the current character with Delete without moving focus [otp-40]', async () => {
		await renderOtp('defaultValue="1234"');
		const inputs = textboxes();
		inputs[1].focus();
		fireEvent.keyDown(inputs[1], { key: 'Delete' });
		expect(slotValues()).toEqual(['1', '3', '4', '', '', '']);
		expect(document.activeElement).toBe(inputs[1]);
		expect(inputs[1].selectionStart).toBe(0);
		expect(inputs[1].selectionEnd).toBe(1);
	});

	it('selects the previous slot value after backspacing into the first slot [otp-41]', async () => {
		await renderOtp('defaultValue="12"');
		const inputs = textboxes();
		inputs[1].focus();
		fireEvent.keyDown(inputs[1], { key: 'Backspace' });
		expect(document.activeElement).toBe(inputs[0]);
		expect(inputs[0].selectionStart).toBe(0);
		expect(inputs[0].selectionEnd).toBe(1);
	});

	it('keeps focus in place when paste is canceled [otp-42]', async () => {
		await renderOtp('(valueChangeDetails)="$event.cancel()"');
		const inputs = textboxes();
		inputs[0].focus();
		pasteText(inputs[0], '1234');
		expect(slotValues()).toEqual(['', '', '', '', '', '']);
		expect(document.activeElement).toBe(inputs[0]);
	});

	it('replaces values from the middle when pasting into a later slot [otp-43]', async () => {
		await renderOtp('defaultValue="123456"');
		const inputs = textboxes();
		inputs[2].focus();
		pasteText(inputs[2], '99');
		expect(slotValues()).toEqual(['1', '2', '9', '9', '5', '6']);
		expect(document.activeElement).toBe(inputs[4]);
	});
});
