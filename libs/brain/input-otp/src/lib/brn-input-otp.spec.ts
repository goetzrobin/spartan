import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import type { InputMode } from './brn-input-otp';
import { BrnInputOtp } from './brn-input-otp';
import { BrnInputOtpInput } from './brn-input-otp-input';
import { BrnInputOtpSlot } from './brn-input-otp-slot';

@Component({
	selector: 'brn-input-otp-config-host',
	imports: [BrnInputOtp, BrnInputOtpInput, BrnInputOtpSlot],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnInputOtp [length]="length()" [slotPattern]="slotPattern()" (valueChange)="changes.push($event)">
			<brn-input-otp-slot index="0" />
			<brn-input-otp-slot index="1" />
			<brn-input-otp-slot index="2" />
			<brn-input-otp-slot index="3" />
			<brn-input-otp-slot index="4" />
			<brn-input-otp-slot index="5" />
			<input brnInputOtpInput />
		</div>
	`,
})
class BrnInputOtpConfigHost {
	public readonly length = signal(6);
	public readonly slotPattern = signal<string | null>(null);
	public readonly changes: string[] = [];
}

describe('BrnInputOtp', () => {
	const setup = async (
		options: {
			length?: number;
			disabled?: boolean;
			inputMode?: InputMode;
			inputId?: string;
			inputAutocomplete?: string;
			autofocus?: boolean;
			mask?: boolean;
			maskChar?: string;
			slotPattern?: string;
			value?: string;
		} = {},
	) => {
		const {
			length = 6,
			disabled = false,
			inputMode = 'numeric',
			inputId,
			inputAutocomplete = 'one-time-code',
			autofocus = false,
			mask = false,
			maskChar,
			slotPattern,
			value,
		} = options;

		let template = `
      <div
        brnInputOtp
        [length]="${length}"
        data-testid="brnInputOtp"
        ${disabled ? 'disabled' : ''}
        [autofocus]="${autofocus}"
        ${mask ? 'mask' : ''}
        ${maskChar ? `maskChar="${maskChar}"` : ''}
        ${slotPattern ? `slotPattern="${slotPattern}"` : ''}
        ${value ? `value="${value}"` : ''}
        ${inputId ? `inputId="${inputId}"` : ''}
      >
    `;

		for (let i = 0; i < length; i++) {
			template += `
        <brn-input-otp-slot [index]="${i}" data-testid="slot-${i}">
          <div data-testid="caret-${i}" class="caret">|</div>
        </brn-input-otp-slot>
      `;
		}

		template += `
        <input
          brnInputOtpInput
          [inputMode]="'${inputMode}'"
          [autocomplete]="'${inputAutocomplete}'"
        />
      </div>
    `;

		const container = await render(template, {
			imports: [BrnInputOtp, BrnInputOtpInput, BrnInputOtpSlot],
		});

		const input = container.container.querySelector('input[data-slot="input-otp"]') as HTMLInputElement;

		return {
			user: userEvent.setup(),
			container,
			input,
			containerElement: screen.getByTestId('brnInputOtp'),
			getSlot: (index: number) => screen.getByTestId(`slot-${index}`),
			getCaret: (index: number) => screen.queryByTestId(`caret-${index}`),
		};
	};

	describe('rendering', () => {
		it('supports the brn-input-otp element selector [ng-otp-7]', async () => {
			const { container } = await render(
				`<brn-input-otp length="3">
          <brn-input-otp-slot index="0" />
          <brn-input-otp-slot index="1" />
          <brn-input-otp-slot index="2" />
          <input brnInputOtpInput />
        </brn-input-otp>`,
				{ imports: [BrnInputOtp, BrnInputOtpInput, BrnInputOtpSlot] },
			);

			expect(container.querySelector('input[data-slot="input-otp"]')).toBeInTheDocument();
		});

		it('renders with correct number of slots [ngotp-1]', async () => {
			await setup({ length: 6 });

			for (let i = 0; i < 6; i++) {
				expect(screen.getByTestId(`slot-${i}`)).toBeInTheDocument();
			}
		});

		it('renders input with correct attributes [otp-68, otp-97]', async () => {
			const { input } = await setup({ length: 6, inputMode: 'tel', inputId: 'custom-id', inputAutocomplete: 'off' });

			expect(input).toBeInTheDocument();
			expect(input).toHaveAttribute('id', 'custom-id');
			expect(input).toHaveAttribute('autocomplete', 'off');
			expect(input).toHaveAttribute('data-slot', 'input-otp');
			expect(input).toHaveAttribute('inputMode', 'tel');
		});

		it('renders with default input mode numeric [ngotp-4]', async () => {
			const { input } = await setup({ length: 6 });

			expect(input).toHaveAttribute('inputMode', 'numeric');
		});
	});

	describe('input behavior', () => {
		it('starts empty', async () => {
			const { input } = await setup({ length: 6 });

			expect(input.value).toBe('');
		});

		it('accepts typed input up to length [ngotp-35]', async () => {
			const { user, input } = await setup({ length: 6 });

			await user.click(input);
			await user.keyboard('123456');

			expect(input.value).toBe('123456');
		});

		it('displays characters in slots [otp-103, ngotp-5]', async () => {
			const { user, input, getSlot } = await setup({ length: 4 });

			await user.click(input);
			await user.keyboard('1234');

			expect(getSlot(0)).toHaveTextContent('1');
			expect(getSlot(1)).toHaveTextContent('2');
			expect(getSlot(2)).toHaveTextContent('3');
			expect(getSlot(3)).toHaveTextContent('4');
		});

		it('enforces length [ng-otp-1]', async () => {
			const { user, input } = await setup({ length: 4 });

			await user.click(input);
			await user.keyboard('123456789');

			expect(input.value).toBe('1239');
		});

		it('replaces last character when exceeding length [ng-otp-1]', async () => {
			const { user, input } = await setup({ length: 4 });

			await user.click(input);
			await user.keyboard('1234');
			expect(input.value).toBe('1234');

			await user.keyboard('5');
			expect(input.value).toBe('1235');
		});

		it('moves caret as user types [otp-7, ngotp-45]', async () => {
			const { user, input, getCaret, getSlot } = await setup({ length: 4 });

			await user.click(input);

			// Initial state - caret in first slot
			expect(getCaret(0)).toBeInTheDocument();

			await user.keyboard('1');
			expect(getSlot(0)).toHaveAttribute('data-active', 'false');
			expect(getSlot(1)).toHaveAttribute('data-active', 'true');
			expect(getCaret(1)).toBeInTheDocument();

			await user.keyboard('2');
			expect(getSlot(2)).toHaveAttribute('data-active', 'true');
			expect(getCaret(2)).toBeInTheDocument();
		});

		it('shows caret in last slot when complete [otp-8, ngotp-46]', async () => {
			const { user, input, getSlot, getCaret } = await setup({ length: 4 });

			await user.click(input);
			await user.keyboard('1234');

			expect(getSlot(3)).toHaveAttribute('data-active', 'true');
			expect(getCaret(3)).not.toBeInTheDocument();
		});
	});

	describe('mask behavior', () => {
		it('masks filled slots while keeping the raw value [otp-101]', async () => {
			const { user, input, getSlot } = await setup({ length: 4, mask: true });

			await user.click(input);
			await user.keyboard('1234');

			expect(input.value).toBe('1234');
			expect(getSlot(0)).toHaveTextContent('•');
			expect(getSlot(3)).toHaveTextContent('•');
		});

		it('supports a custom mask character [ng-otp-9]', async () => {
			const { user, input, getSlot } = await setup({ length: 4, mask: true, maskChar: '*' });

			await user.click(input);
			await user.keyboard('12');

			expect(input.value).toBe('12');
			expect(getSlot(0)).toHaveTextContent('*');
			expect(getSlot(1)).toHaveTextContent('*');
		});

		it('does not mask empty slots [ng-otp-9]', async () => {
			const { getSlot } = await setup({ length: 4, mask: true });

			expect(getSlot(0)).not.toHaveTextContent('•');
		});
	});

	describe('pattern behavior', () => {
		it('filters characters that do not match the pattern [otp-10, ngotp-33]', async () => {
			const { user, input, getSlot } = await setup({ length: 4, slotPattern: '[0-9]' });

			await user.click(input);
			await user.keyboard('1a2b3');

			expect(input.value).toBe('123');
			expect(getSlot(0)).toHaveTextContent('1');
			expect(getSlot(2)).toHaveTextContent('3');
		});

		it('filters pasted characters [otp-150, ngotp-38]', async () => {
			const { input } = await setup({ length: 4, slotPattern: '[0-9]' });

			await userEvent.click(input);
			await userEvent.paste('1a2b34');

			expect(input.value).toBe('1234');
		});

		it('normalizes an external value [otp-56, ngotp-27]', async () => {
			const { input, getSlot } = await setup({ length: 4, slotPattern: '[0-9]', value: '12a3' });

			expect(input.value).toBe('123');
			expect(getSlot(0)).toHaveTextContent('1');
			expect(getSlot(2)).toHaveTextContent('3');
		});

		it('supports alphanumeric patterns [otp-63, otp-152]', async () => {
			const { user, input } = await setup({ length: 4, slotPattern: '[A-Za-z0-9]' });

			await user.click(input);
			await user.keyboard('a1B2!');

			expect(input.value).toBe('a1B2');
		});
	});

	describe('number input', () => {
		it('does not call setSelectionRange on unsupported input types [ng-otp-3]', async () => {
			const { container } = await render(
				`<div brnInputOtp [length]="4">
					<brn-input-otp-slot index="0" />
					<brn-input-otp-slot index="1" />
					<brn-input-otp-slot index="2" />
					<brn-input-otp-slot index="3" />
					<input type="number" brnInputOtpInput />
				</div>`,
				{ imports: [BrnInputOtp, BrnInputOtpInput, BrnInputOtpSlot] },
			);

			const input = container.querySelector('input') as HTMLInputElement;
			const user = userEvent.setup();

			await user.click(input);
			await user.keyboard('12345');

			expect(input.value).toBe('1235');

			await userEvent.click(input);
			await userEvent.paste('123456');

			expect(input.value).toBe('1234');
		});
	});

	describe('configuration changes', () => {
		it('preserves the current value when length changes and applies it on the next edit [otp-73, ngotp-56, ng-otp-2]', async () => {
			const { container, fixture } = await render(BrnInputOtpConfigHost);
			const host = fixture.componentInstance;
			const input = container.querySelector('input') as HTMLInputElement;
			const user = userEvent.setup();

			await user.click(input);
			await user.keyboard('123456');

			host.length.set(4);
			fixture.detectChanges();
			await fixture.whenStable();

			expect(input.value).toBe('123456');
			expect(host.changes.at(-1)).toBe('123456');

			await user.click(input);
			await user.keyboard('7');

			expect(input.value).toBe('1237');
			expect(host.changes.at(-1)).toBe('1237');
		});

		it('preserves the current value when slotPattern changes and applies it on the next edit [ng-otp-2]', async () => {
			const { container, fixture } = await render(BrnInputOtpConfigHost);
			const host = fixture.componentInstance;
			const input = container.querySelector('input') as HTMLInputElement;
			const user = userEvent.setup();

			await user.click(input);
			await user.keyboard('12a3');

			host.slotPattern.set('[0-9]');
			fixture.detectChanges();
			await fixture.whenStable();

			expect(input.value).toBe('12a3');
			expect(host.changes.at(-1)).toBe('12a3');

			await user.click(input);
			await user.keyboard('b');

			expect(input.value).toBe('123');
			expect(host.changes.at(-1)).toBe('123');
		});
	});

	describe('paste behavior', () => {
		it('handles paste with exact length [ngotp-36]', async () => {
			const { input } = await setup({ length: 6 });

			await userEvent.click(input);
			await userEvent.paste('123456');

			expect(input.value).toBe('123456');
		});

		it('handles paste with content longer than length [otp-150, ngotp-39]', async () => {
			const { input } = await setup({ length: 6 });

			await userEvent.click(input);
			await userEvent.paste('123456789');

			expect(input.value).toBe('123456');
		});

		it('handles paste with content shorter than length [ngotp-37]', async () => {
			const { input } = await setup({ length: 6 });

			await userEvent.click(input);
			await userEvent.paste('123');

			expect(input.value).toBe('123');
		});

		it('displays pasted content in slots [otp-105, ngotp-36]', async () => {
			const { input, getSlot } = await setup({ length: 4 });

			await userEvent.click(input);
			await userEvent.paste('1234');

			expect(getSlot(0)).toHaveTextContent('1');
			expect(getSlot(1)).toHaveTextContent('2');
			expect(getSlot(2)).toHaveTextContent('3');
			expect(getSlot(3)).toHaveTextContent('4');
		});
	});

	describe('accessibility', () => {
		const renderInput = (attrs = '', otpAttrs = '') =>
			render(
				`<div brnInputOtp length="4" ${otpAttrs}>
					<input brnInputOtpInput ${attrs} />
				</div>`,
				{ imports: [BrnInputOtp, BrnInputOtpInput] },
			);

		it('reflects forceInvalid as aria-invalid on the input [ng-otp-4]', async () => {
			const { container } = await renderInput('', 'forceInvalid');

			expect(container.querySelector('input')).toHaveAttribute('aria-invalid', 'true');
		});

		it('lets the input override aria-invalid [ng-otp-5]', async () => {
			const { container } = await renderInput('aria-invalid="false"', 'forceInvalid');

			expect(container.querySelector('input')).not.toHaveAttribute('aria-invalid');
		});

		it('applies a manual aria-describedby without a Field [otp-94]', async () => {
			const { container } = await renderInput('aria-describedby="otp-hint"');

			expect(container.querySelector('input')).toHaveAttribute('aria-describedby', 'otp-hint');
		});
	});

	describe('disabled state', () => {
		it('disables input when disabled prop is true [ngotp-6, ngotp-51]', async () => {
			const { input } = await setup({ length: 6, disabled: true });

			expect(input).toBeDisabled();
		});

		it('does not accept input when disabled [otp-98, ngotp-7, ngotp-52]', async () => {
			const { user, input } = await setup({ length: 6, disabled: true });

			await user.click(input);
			await user.keyboard('123');

			expect(input.value).toBe('');
		});
	});

	describe('focus behavior', () => {
		it('autofocus input [ngotp-55, ng-otp-6]', async () => {
			const { input } = await setup({ length: 6, autofocus: true });

			// Wait for afterNextRender to apply the autofocus
			await new Promise((resolve) => setTimeout(resolve, 0));

			expect(input).toHaveFocus();
		});

		it('input should not be autofocused if not explicitly requested [ng-otp-6]', async () => {
			const { input } = await setup({ length: 6 });

			expect(input).not.toHaveFocus();
		});

		it('applies focus state when focused', async () => {
			const { user, input } = await setup({ length: 6 });

			await user.click(input);

			expect(input).toHaveFocus();
		});

		it('removes focus state on blur', async () => {
			const { user, input } = await setup({ length: 6 });

			await user.click(input);
			expect(input).toHaveFocus();

			await user.tab();
			expect(input).not.toHaveFocus();
		});
	});

	describe('slot rendering', () => {
		it('marks active slot correctly [otp-6, ngotp-43]', async () => {
			const { user, input, getSlot } = await setup({ length: 4 });

			await user.click(input);
			expect(getSlot(0)).toHaveAttribute('data-active', 'true');

			await user.keyboard('12');
			expect(getSlot(0)).toHaveAttribute('data-active', 'false');
			expect(getSlot(1)).toHaveAttribute('data-active', 'false');
			expect(getSlot(2)).toHaveAttribute('data-active', 'true');
		});

		it('shows fake caret only in current slot [ngotp-44]', async () => {
			const { user, input, getCaret } = await setup({ length: 4 });

			await user.click(input);
			expect(getCaret(0)).toBeInTheDocument();
			expect(getCaret(1)).not.toBeInTheDocument();

			await user.keyboard('1');
			expect(getCaret(0)).not.toBeInTheDocument();
			expect(getCaret(1)).toBeInTheDocument();
			expect(getCaret(2)).not.toBeInTheDocument();
		});

		it('does not show caret when input is complete [ngotp-46]', async () => {
			const { user, input, getCaret } = await setup({ length: 4 });

			await user.click(input);
			await user.keyboard('1234');

			expect(getCaret(0)).not.toBeInTheDocument();
			expect(getCaret(1)).not.toBeInTheDocument();
			expect(getCaret(2)).not.toBeInTheDocument();
			expect(getCaret(3)).not.toBeInTheDocument();
		});

		it('renders empty slots correctly [ngotp-28]', async () => {
			const { getSlot } = await setup({ length: 4 });

			expect(getSlot(0)).not.toHaveTextContent(/[0-9]/);
			expect(getSlot(1)).not.toHaveTextContent(/[0-9]/);
			expect(getSlot(2)).not.toHaveTextContent(/[0-9]/);
			expect(getSlot(3)).not.toHaveTextContent(/[0-9]/);
		});

		it('renders partially filled slots correctly [ngotp-31]', async () => {
			const { user, input, getSlot } = await setup({ length: 4 });

			await user.click(input);
			await user.keyboard('12');

			expect(getSlot(0)).toHaveTextContent('1');
			expect(getSlot(1)).toHaveTextContent('2');
			expect(getSlot(2)).not.toHaveTextContent(/[0-9]/);
			expect(getSlot(3)).not.toHaveTextContent(/[0-9]/);
		});
	});

	describe('input modes', () => {
		it('supports numeric input mode [ngotp-25]', async () => {
			const { input } = await setup({ length: 6, inputMode: 'numeric' });

			expect(input).toHaveAttribute('inputMode', 'numeric');
		});

		it('supports text input mode [otp-67]', async () => {
			const { input } = await setup({ length: 6, inputMode: 'text' });

			expect(input).toHaveAttribute('inputMode', 'text');
		});

		it('supports tel input mode [ngotp-25]', async () => {
			const { input } = await setup({ length: 6, inputMode: 'tel' });

			expect(input).toHaveAttribute('inputMode', 'tel');
		});
	});

	describe('different lengths', () => {
		it('works with 4 digits [ng-otp-11]', async () => {
			const { user, input } = await setup({ length: 4 });

			await user.click(input);
			await user.keyboard('1234');

			expect(input.value).toBe('1234');
		});

		it('works with 8 digits [ng-otp-11]', async () => {
			const { user, input } = await setup({ length: 8 });

			await user.click(input);
			await user.keyboard('12345678');

			expect(input.value).toBe('12345678');
		});

		it('creates correct number of slots for different lengths [ngotp-1, ng-otp-11]', async () => {
			const { getSlot } = await setup({ length: 3 });

			expect(getSlot(0)).toBeInTheDocument();
			expect(getSlot(1)).toBeInTheDocument();
			expect(getSlot(2)).toBeInTheDocument();
			expect(screen.queryByTestId('slot-3')).not.toBeInTheDocument();
		});
	});
});
