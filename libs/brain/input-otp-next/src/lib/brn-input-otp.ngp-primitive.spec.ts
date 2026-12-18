import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { fireEvent, render, screen } from '@testing-library/angular';
import testingUserEvent from '@testing-library/user-event';
import { userEvent } from 'vitest/browser';
import { BrnInputOtpImports } from '../index';
import { BrnInputOtpRoot } from './brn-input-otp-root';
import { ngpHidden, ngpSlot, ngpSlots, renderNgp } from './testing/brn-input-otp-ngp.test';
import { otpImports, pasteText } from './testing/brn-input-otp-testing.test';

@Component({
	selector: 'brn-test-reset-otp',
	imports: [BrnInputOtpImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-input-otp length="3" [value]="value()" (valueChange)="value.set($event)">
			@for (slot of [0, 1, 2]; track slot) {
				<input brnInputOtpInput [attr.data-testid]="'slot-' + slot" />
			}
		</brn-input-otp>
	`,
})
class ResetOtp {
	public readonly value = signal('');
}

describe('BrnInputOtp, ng-primitives NgpInputOtp', () => {
	describe('roles and attributes', () => {
		it('renders the container, hidden input, and slots [ngotp-18]', async () => {
			await renderNgp(2);
			expect(screen.getByTestId('input-otp')).toBeInTheDocument();
			expect(ngpHidden()).toBeInTheDocument();
			expect(ngpSlot(0)).toBeInTheDocument();
			expect(ngpSlot(1)).toBeInTheDocument();
		});

		it('exposes autocomplete="one-time-code" on the hidden input [ngotp-19]', async () => {
			await renderNgp(1);
			expect(ngpHidden()).toHaveAttribute('autocomplete', 'one-time-code');
		});

		it('auto-assigns slot indices in registration order [ngotp-21]', async () => {
			await renderNgp(3);
			expect(ngpSlot(0)).toHaveAttribute('data-slot-index', '0');
			expect(ngpSlot(1)).toHaveAttribute('data-slot-index', '1');
			expect(ngpSlot(2)).toHaveAttribute('data-slot-index', '2');
		});

		it('reflects the input mode onto the input [ngotp-25]', async () => {
			await renderNgp(1, `inputMode="tel"`);
			expect(ngpHidden()).toHaveAttribute('inputmode', 'tel');
		});
	});

	describe('initial value', () => {
		it('spreads the initial value across the slots [ngotp-27]', async () => {
			await renderNgp(3, `[value]="'123'"`);
			expect(ngpHidden().value).toBe('123');
			expect(ngpSlot(0)).toHaveValue('1');
			expect(ngpSlot(1)).toHaveValue('2');
			expect(ngpSlot(2)).toHaveValue('3');
		});

		it('renders empty slots for an empty value [ngotp-28]', async () => {
			await renderNgp(2, `[value]="''"`);
			expect(ngpSlot(0)).toHaveValue('');
			expect(ngpSlot(1)).toHaveValue('');
		});

		it('only displays as many characters as there are slots [ngotp-29]', async () => {
			await renderNgp(3, `[value]="'12345'"`);
			expect(ngpSlot(0)).toHaveValue('1');
			expect(ngpSlot(1)).toHaveValue('2');
			expect(ngpSlot(2)).toHaveValue('3');
		});

		it('marks filled slots with data-filled [ngotp-30]', async () => {
			await renderNgp(3, `[value]="'12'"`);
			expect(ngpSlot(0)).toHaveAttribute('data-filled');
			expect(ngpSlot(1)).toHaveAttribute('data-filled');
			expect(ngpSlot(2)).not.toHaveAttribute('data-filled');
		});
	});

	describe('typing and entry', () => {
		it('distributes typed characters across the slots [ngotp-31]', async () => {
			await renderNgp(3);
			fireEvent.input(ngpHidden(), { target: { value: '123' } });
			expect(ngpSlot(0)).toHaveValue('1');
			expect(ngpSlot(1)).toHaveValue('2');
			expect(ngpSlot(2)).toHaveValue('3');
		});

		it('marks slots as filled as characters are entered [ngotp-32]', async () => {
			await renderNgp(3);
			fireEvent.input(ngpHidden(), { target: { value: '12' } });
			expect(ngpSlot(0)).toHaveAttribute('data-filled');
			expect(ngpSlot(1)).toHaveAttribute('data-filled');
			expect(ngpSlot(2)).not.toHaveAttribute('data-filled');
		});

		it('rejects characters that do not match the pattern [ngotp-33]', async () => {
			await renderNgp(4);
			const input = ngpHidden();
			fireEvent.input(input, { target: { value: '1a2b' } });
			expect(input.value).toBe('12');
			expect(ngpSlot(0)).toHaveValue('1');
			expect(ngpSlot(1)).toHaveValue('2');
			expect(ngpSlot(2)).toHaveValue('');
		});

		it('caps typed input at the number of slots [ngotp-34]', async () => {
			await renderNgp(3);
			const input = ngpHidden();
			fireEvent.input(input, { target: { value: '123456' } });
			expect(input.value).toBe('123');
			expect(ngpSlot(0)).toHaveValue('1');
			expect(ngpSlot(1)).toHaveValue('2');
			expect(ngpSlot(2)).toHaveValue('3');
		});

		it('types through the real input via the keyboard [ngotp-35]', async () => {
			const view = await renderNgp(4);
			await userEvent.click(ngpSlot(0));
			await userEvent.keyboard('42');
			await view.fixture.whenStable();
			expect(ngpHidden().value).toBe('42');
			expect(ngpSlot(0)).toHaveValue('4');
			expect(ngpSlot(1)).toHaveValue('2');
		});
	});

	describe('paste', () => {
		it('fills every slot from a full pasted code [ngotp-36]', async () => {
			await renderNgp(4);
			pasteText(ngpSlot(0), '1234');
			expect(ngpHidden().value).toBe('1234');
			expect(ngpSlot(0)).toHaveValue('1');
			expect(ngpSlot(3)).toHaveValue('4');
		});

		it('accepts a partial pasted code [ngotp-37]', async () => {
			await renderNgp(4);
			pasteText(ngpSlot(0), '12');
			expect(ngpHidden().value).toBe('12');
			expect(ngpSlot(0)).toHaveValue('1');
			expect(ngpSlot(1)).toHaveValue('2');
			expect(ngpSlot(2)).toHaveValue('');
		});

		it('strips pattern-violating characters from the paste [ngotp-38]', async () => {
			await renderNgp(4);
			pasteText(ngpSlot(0), '1-2-3-4');
			expect(ngpHidden().value).toBe('1234');
		});

		it('caps a pasted code longer than the slots [ngotp-39]', async () => {
			await renderNgp(4);
			pasteText(ngpSlot(0), '1234567890');
			expect(ngpHidden().value).toBe('1234');
		});

		it('applies a custom paste transformer before validation [ngotp-40]', async () => {
			await renderNgp(4, `validationType="none" [normalizeValue]="transformer"`, {
				transformer: (text: string) => text.replace(/\D/g, ''),
			});
			pasteText(ngpSlot(0), 'code: 9 8 7 6');
			expect(ngpHidden().value).toBe('9876');
		});
	});

	describe('backspace and delete', () => {
		it('shortens the value and moves the active slot backwards [ngotp-41]', async () => {
			const view = await renderNgp(5);
			ngpSlot(0).focus();
			fireEvent.input(ngpSlot(0), { target: { value: '123' } });
			expect(ngpSlot(3)).toHaveAttribute('data-caret');
			fireEvent.keyDown(ngpSlot(3), { key: 'Backspace' });
			await view.fixture.whenStable();
			expect(ngpHidden().value).toBe('12');
			expect(ngpSlot(2)).toHaveAttribute('data-caret');
			expect(ngpSlot(2)).not.toHaveAttribute('data-filled');
		});

		it('clears back to empty [ngotp-42]', async () => {
			await renderNgp(3);
			const input = ngpHidden();
			fireEvent.input(input, { target: { value: '12' } });
			fireEvent.input(input, { target: { value: '' } });
			expect(input.value).toBe('');
			expect(ngpSlot(0)).toHaveValue('');
			expect(ngpSlot(0)).not.toHaveAttribute('data-filled');
		});
	});

	describe('focus, selection and navigation', () => {
		it('activates the first slot on focus [ngotp-43]', async () => {
			await renderNgp(2);
			fireEvent.focusIn(ngpSlot(0));
			expect(ngpSlot(0)).toHaveAttribute('data-active');
		});

		it('shows a caret in the empty focused slot [ngotp-44]', async () => {
			await renderNgp(2);
			fireEvent.focusIn(ngpSlot(0));
			expect(ngpSlot(0)).toHaveAttribute('data-caret');
		});

		it('advances the active/caret slot as characters are entered [ngotp-45]', async () => {
			await renderNgp(4);
			ngpSlot(0).focus();
			fireEvent.input(ngpSlot(0), { target: { value: '12' } });
			expect(ngpSlot(2)).toHaveAttribute('data-caret');
			expect(ngpSlot(2)).toHaveAttribute('data-active');
			expect(ngpSlot(0)).not.toHaveAttribute('data-caret');
		});

		it('keeps the last slot active (no caret) once the code is complete [ngotp-46]', async () => {
			await renderNgp(3);
			ngpSlot(0).focus();
			fireEvent.input(ngpSlot(0), { target: { value: '123' } });
			expect(ngpSlot(2)).toHaveAttribute('data-active');
			expect(ngpSlot(2)).not.toHaveAttribute('data-caret');
		});

		it('removes the active state on blur [ngotp-47]', async () => {
			await renderNgp(2);
			fireEvent.focusIn(ngpSlot(0));
			expect(ngpSlot(0)).toHaveAttribute('data-active');
			fireEvent.focusOut(ngpSlot(0));
			expect(ngpSlot(0)).not.toHaveAttribute('data-active');
		});

		it('focuses the OTP when a slot is clicked [ngotp-48]', async () => {
			await renderNgp(2);
			fireEvent.mouseDown(ngpSlot(1));
			expect(ngpSlot(0)).toHaveFocus();
		});
	});

	describe('placeholder', () => {
		it('shows the placeholder in empty slots and flags them [ngotp-49]', async () => {
			await renderNgp(2, `placeholder="•"`);
			expect(ngpSlot(0)).toHaveAttribute('placeholder', '•');
			expect(ngpSlot(0)).toHaveAttribute('data-placeholder');
			expect(ngpSlot(1)).toHaveAttribute('placeholder', '•');
			expect(ngpSlot(1)).toHaveAttribute('data-placeholder');
		});

		it('does not show the placeholder in filled slots [ngotp-50]', async () => {
			await renderNgp(2, `[value]="'1'" placeholder="•"`);
			expect(ngpSlot(0)).toHaveValue('1');
			expect(ngpSlot(0)).not.toHaveAttribute('placeholder');
			expect(ngpSlot(0)).not.toHaveAttribute('data-placeholder');
			expect(ngpSlot(1)).toHaveAttribute('placeholder', '•');
			expect(ngpSlot(1)).toHaveAttribute('data-placeholder');
		});
	});

	describe('disabled', () => {
		it('reflects the disabled attribute onto the input [ngotp-51]', async () => {
			await renderNgp(1, `[disabled]="true"`);
			expect(ngpHidden()).toHaveAttribute('disabled');
		});

		it('ignores typing while disabled [ngotp-52]', async () => {
			await renderNgp(3, `[disabled]="true"`);
			fireEvent.input(ngpHidden(), { target: { value: '123' } });
			expect(ngpSlot(0)).toHaveValue('');
			expect(ngpSlot(0)).not.toHaveAttribute('data-filled');
		});

		it('ignores paste while disabled [ngotp-53]', async () => {
			await renderNgp(3, `[disabled]="true"`);
			pasteText(ngpSlot(0), '123');
			expect(ngpSlot(0)).toHaveValue('');
		});

		it('does not focus the input when a slot is clicked while disabled [ngotp-54]', async () => {
			await renderNgp(2, `[disabled]="true"`);
			fireEvent.mouseDown(ngpSlot(1));
			expect(ngpSlot(0)).not.toHaveFocus();
			expect(ngpSlot(1)).not.toHaveFocus();
		});
	});

	describe('directive API', () => {
		it('focuses the OTP through the root focus() [ngotp-55]', async () => {
			const view = await renderNgp(3);
			view.fixture.debugElement
				.query((node) => node.name === 'brn-input-otp')
				.injector.get(BrnInputOtpRoot)
				.focus();
			expect(document.activeElement).toBe(ngpSlot(0));
		});

		it('emits valueChange as the value changes [ngotp-56]', async () => {
			const valueChange = vi.fn();
			await renderNgp(3, `(valueChange)="valueChange($event)"`, { valueChange });
			fireEvent.input(ngpHidden(), { target: { value: '12' } });
			expect(valueChange).toHaveBeenCalledWith('12');
		});

		it('emits complete only once the OTP is fully entered [ngotp-57]', async () => {
			const complete = vi.fn();
			await renderNgp(3, `(valueComplete)="complete($event)"`, { complete });
			const input = ngpHidden();
			fireEvent.input(input, { target: { value: '12' } });
			expect(complete).not.toHaveBeenCalled();
			fireEvent.input(input, { target: { value: '123' } });
			expect(complete).toHaveBeenCalledWith('123');
			expect(complete).toHaveBeenCalledTimes(1);
		});

		it('does not re-emit valueChange when the value is unchanged [ngotp-58]', async () => {
			const valueChange = vi.fn();
			await renderNgp(2, `[value]="'12'" (valueChange)="valueChange($event)"`, { valueChange });
			fireEvent.input(ngpHidden(), { target: { value: '12' } });
			expect(valueChange).not.toHaveBeenCalled();
		});

		it('does not emit complete when a complete value is shortened [ngotp-62]', async () => {
			const complete = vi.fn();
			await renderNgp(3, `(valueComplete)="complete($event)"`, { complete });
			const input = ngpHidden();
			fireEvent.input(input, { target: { value: '123' } });
			fireEvent.input(input, { target: { value: '12' } });
			expect(complete).toHaveBeenCalledTimes(1);
		});
	});

	describe('programmatic value updates', () => {
		it('updates the slots when the bound value changes [ngotp-63]', async () => {
			const view = await renderNgp(2, `[value]="value"`, { value: '12' });
			expect(ngpSlot(0)).toHaveValue('1');
			await view.rerender({ componentProperties: { value: '34' } });
			await view.fixture.whenStable();
			expect(ngpSlot(0)).toHaveValue('3');
			expect(ngpSlot(1)).toHaveValue('4');
		});

		it('keeps the hidden input value in sync after a programmatic change [ngotp-64]', async () => {
			const view = await renderNgp(2, `[value]="value"`, { value: '12' });
			expect(ngpHidden().value).toBe('12');
			await view.rerender({ componentProperties: { value: '34' } });
			await view.fixture.whenStable();
			expect(ngpHidden().value).toBe('34');
		});
	});

	describe('interaction data attributes', () => {
		it('toggles data-hover on mouse enter/leave [ngotp-65]', async () => {
			await renderNgp(1);
			const container = screen.getByTestId('input-otp');
			fireEvent.mouseEnter(container);
			expect(container).toHaveAttribute('data-hover');
			fireEvent.mouseLeave(container);
			expect(container).not.toHaveAttribute('data-hover');
		});

		it('removes data-press when the press is released outside the OTP', async () => {
			await renderNgp(1);
			const container = screen.getByTestId('input-otp');
			fireEvent.pointerDown(container);
			expect(container).toHaveAttribute('data-press');
			fireEvent.pointerUp(document.body);
			expect(container).not.toHaveAttribute('data-press');
		});

		it('removes data-press when the browser cancels the press', async () => {
			await renderNgp(1);
			const container = screen.getByTestId('input-otp');
			fireEvent.pointerDown(container);
			expect(container).toHaveAttribute('data-press');
			fireEvent.pointerCancel(container);
			expect(container).not.toHaveAttribute('data-press');
		});

		it('toggles data-press on pointer down/up [ngotp-66]', async () => {
			await renderNgp(1);
			const container = screen.getByTestId('input-otp');
			fireEvent.pointerDown(container);
			expect(container).toHaveAttribute('data-press');
			fireEvent.pointerUp(container);
			expect(container).not.toHaveAttribute('data-press');
		});
	});

	describe('slot registration lifecycle', () => {
		it('re-indexes the slots when a slot is removed', async () => {
			const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
			try {
				const view = await render(
					`<brn-input-otp data-testid="input-otp" [length]="showLast ? 3 : 2">
						${ngpSlots(2)}
						@if (showLast) {
							<input brnInputOtpInput data-testid="slot-2" />
						}
					</brn-input-otp>`,
					{ imports: otpImports, componentProperties: { showLast: true } },
				);
				expect(ngpHidden()).toHaveAttribute('maxlength', '3');
				expect(ngpSlot(2)).toHaveAttribute('data-slot-index', '2');
				await view.rerender({ componentProperties: { showLast: false } });
				await view.fixture.whenStable();
				expect(screen.queryByTestId('slot-2')).not.toBeInTheDocument();
				expect(ngpHidden()).toHaveAttribute('maxlength', '2');
				expect(ngpSlot(0)).toHaveAttribute('data-slot-index', '0');
				expect(ngpSlot(1)).toHaveAttribute('data-slot-index', '1');
			} finally {
				warn.mockRestore();
			}
		});
	});

	describe('reset', () => {
		it('should start from an empty input after a typed code is cleared through the binding [ngotp-68]', async () => {
			const user = testingUserEvent.setup();
			const view = await render(ResetOtp);
			await user.click(ngpSlot(0));
			await user.keyboard('123');
			expect(view.fixture.componentInstance.value()).toBe('123');
			view.fixture.componentInstance.value.set('');
			await view.fixture.whenStable();
			expect(ngpHidden().value).toBe('');
			expect(ngpSlot(0)).not.toHaveAttribute('data-filled');
			await user.keyboard('4');
			await view.fixture.whenStable();
			expect(view.fixture.componentInstance.value()).toBe('4');
			expect(ngpSlot(0)).toHaveValue('4');
			expect(ngpSlot(1)).not.toHaveAttribute('data-filled');
		});
	});
});
