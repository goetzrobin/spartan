import { render, screen } from '@testing-library/angular';
import { userEvent } from 'vitest/browser';
import { hiddenInput, otpImports, otpSlots } from './testing/brn-input-otp-testing.test';

const MODIFIER = navigator.platform.includes('Mac') ? 'Meta' : 'Control';

function slotsWithIds(count: number): string {
	return Array.from({ length: count }, (_, index) => `<input brnInputOtpInput data-testid="slot-${index}" />`).join('');
}

async function renderBase(attrs = '') {
	const view = await render(
		`<brn-input-otp data-testid="input-otp-renderer" length="6" ${attrs}>${slotsWithIds(6)}</brn-input-otp>`,
		{
			imports: otpImports,
		},
	);
	const slot = (index: number): HTMLInputElement => screen.getByTestId<HTMLInputElement>(`slot-${index}`);
	const value = async (): Promise<string> => {
		await view.fixture.whenStable();
		return hiddenInput()?.value ?? '';
	};
	const focused = (): number => [0, 1, 2, 3, 4, 5].findIndex((index) => slot(index) === document.activeElement);
	return { view, slot, value, focused };
}

function expectSelected(input: HTMLInputElement): void {
	expect(input).toHaveFocus();
	expect([input.selectionStart, input.selectionEnd]).toEqual([0, input.value.length]);
}

describe('BrnInputOtp, input-otp playground tests', () => {
	it('should backspace previous word (even if there is not a selected character) [iotp-1]', async () => {
		const { slot, value } = await renderBase();
		await userEvent.click(slot(0));
		await userEvent.keyboard('1234');
		expect(await value()).toBe('1234');
		await userEvent.keyboard(`{${MODIFIER}>}{Backspace}{/${MODIFIER}}`);
		expect(await value()).toBe('');
	});

	it('should forward-delete character when pressing delete [iotp-3]', async () => {
		const { slot, value } = await renderBase();
		await userEvent.click(slot(0));
		await userEvent.keyboard('123456');
		expect(await value()).toBe('123456');
		await userEvent.keyboard('{Delete}');
		expect(await value()).toBe('12345');
		await userEvent.click(slot(0));
		await userEvent.keyboard('{Delete}');
		expect(await value()).toBe('2345');
		await userEvent.click(slot(2));
		await userEvent.keyboard('{Delete}');
		expect(await value()).toBe('235');
	});

	it('should receive props accordingly [iotp-4]', async () => {
		await render(
			`<brn-input-otp length="2" disabled>${otpSlots(2, 'data-testid="input-otp-1"')}</brn-input-otp>
			<brn-input-otp length="2" inputMode="numeric"><input brnInputOtpInput data-testid="input-otp-2" />${otpSlots(1)}</brn-input-otp>
			<brn-input-otp length="2" inputMode="text"><input brnInputOtpInput data-testid="input-otp-3" />${otpSlots(1)}</brn-input-otp>
			<brn-input-otp length="2" class="testclassname" data-testid="container-4">${otpSlots(2)}</brn-input-otp>
			<brn-input-otp length="3"><input brnInputOtpInput data-testid="input-otp-5" />${otpSlots(2)}</brn-input-otp>
			<brn-input-otp length="2" id="testid" name="testname"><input brnInputOtpInput data-testid="input-otp-6" />${otpSlots(1)}</brn-input-otp>
			<brn-input-otp length="2"><input brnInputOtpInput pattern=" " data-testid="input-otp-7" />${otpSlots(1)}</brn-input-otp>`,
			{ imports: otpImports },
		);
		for (const input of screen.getAllByTestId('input-otp-1')) expect(input).toBeDisabled();
		expect(screen.getByTestId('input-otp-2')).toHaveAttribute('inputmode', 'numeric');
		expect(screen.getByTestId('input-otp-3')).toHaveAttribute('inputmode', 'text');
		expect(screen.getByTestId('container-4')).toHaveClass('testclassname');
		expect(screen.getByTestId('input-otp-5')).toHaveAttribute('maxLength', '3');
		expect(screen.getByTestId('input-otp-6')).toHaveAttribute('id', 'testid');
		expect(document.querySelector('input[name="testname"]')).not.toBeNull();
		expect(screen.getByTestId('input-otp-7')).toHaveAttribute('pattern', ' ');
	});

	it('should expose focus flags [iotp-5]', async () => {
		const { view, slot } = await renderBase();
		const renderer = screen.getByTestId('input-otp-renderer');
		slot(0).focus();
		await view.fixture.whenStable();
		expect(renderer).toHaveAttribute('data-focused', '');
		slot(0).blur();
		await view.fixture.whenStable();
		expect(renderer).not.toHaveAttribute('data-focused');
	});

	it('should expose hover flags [iotp-6]', async () => {
		const { view } = await renderBase();
		const renderer = screen.getByTestId('input-otp-renderer');
		expect(renderer).not.toHaveAttribute('data-hover');
		await userEvent.hover(renderer);
		await view.fixture.whenStable();
		expect(renderer).toHaveAttribute('data-hover', '');
	});

	it('should replace selected char if another is pressed [iotp-7]', async () => {
		const { slot, value } = await renderBase();
		await userEvent.click(slot(0));
		await userEvent.keyboard('123');
		await userEvent.keyboard('{ArrowLeft}');
		await userEvent.keyboard('1');
		expect(await value()).toBe('121');
	});

	it('should replace last char if another one is pressed [iotp-8]', async () => {
		const { slot, value } = await renderBase();
		await userEvent.click(slot(0));
		await userEvent.keyboard('1234567');
		expect(await value()).toBe('123457');
	});

	it('should move slot selection with arrow keys when input is full [iotp-9]', async () => {
		const { slot, value, focused } = await renderBase();
		await userEvent.click(slot(0));
		await userEvent.keyboard('123456');
		expect(await value()).toBe('123456');
		expectSelected(slot(5));
		const press = async (key: string, index: number) => {
			await userEvent.keyboard(`{${key}}`);
			expect(focused()).toBe(index);
			expectSelected(slot(index));
		};
		await press('ArrowLeft', 4);
		await press('ArrowLeft', 3);
		await press('ArrowRight', 4);
		await press('ArrowRight', 5);
		await press('ArrowRight', 5);
		for (let index = 4; index >= 0; index--) await press('ArrowLeft', index);
		await press('ArrowLeft', 0);
	});

	it('should select previous slot when pressing arrow left in insert mode [iotp-10]', async () => {
		const { slot, value, focused } = await renderBase();
		await userEvent.click(slot(0));
		await userEvent.keyboard('123');
		expect(await value()).toBe('123');
		expect(focused()).toBe(3);
		expect(slot(3)).toHaveAttribute('data-caret');
		await userEvent.keyboard('{ArrowLeft}');
		expect(focused()).toBe(2);
		expectSelected(slot(2));
		await userEvent.keyboard('{ArrowLeft}');
		expect(focused()).toBe(1);
		expectSelected(slot(1));
	});

	it('should expose the slot value [iotp-12]', async () => {
		const { slot, value } = await renderBase();
		await userEvent.click(slot(0));
		await userEvent.keyboard('1');
		expect(await value()).toBe('1');
		expect(slot(0)).toHaveValue('1');
		expect(slot(1)).toHaveValue('');
		await userEvent.keyboard('23456');
		expect(await value()).toBe('123456');
		expect([1, 2, 3, 4, 5].map((index) => slot(index).value)).toEqual(['2', '3', '4', '5', '6']);
	});

	it('should start as empty value [iotp-13]', async () => {
		const { value } = await renderBase();
		expect(await value()).toBe('');
	});

	it('should change the input value [iotp-14]', async () => {
		const { slot, value } = await renderBase();
		await userEvent.click(slot(0));
		await userEvent.keyboard('1');
		expect(await value()).toBe('1');
		await userEvent.keyboard('23456');
		expect(await value()).toBe('123456');
	});

	it('should prevent typing greater than max length [iotp-15]', async () => {
		const { slot, value } = await renderBase();
		await userEvent.click(slot(0));
		await userEvent.keyboard('123456');
		expect(await value()).toBe('123456');
		await userEvent.keyboard('7');
		expect(await value()).toBe('123457');
	});

	it('should autofocus [iotp-18]', async () => {
		const { view, slot } = await renderBase('autofocus');
		await view.fixture.whenStable();
		expect(slot(0)).toHaveFocus();
	});

	it('should disable the input on complete [iotp-19]', async () => {
		const { slot, value } = await renderBase('[disabled]="done" (valueComplete)="done = true"');
		await userEvent.click(slot(0));
		await userEvent.keyboard('123456');
		expect(await value()).toBe('123456');
		expect(slot(5)).toBeDisabled();
	});
});
