import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import { userEvent } from 'vitest/browser';
import { BrnButton } from './brn-button';

@Component({
	imports: [BrnButton],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button [disabled]="isDisabled()" brnButton>Test</button>
	`,
})
class ButtonHost {
	public readonly isDisabled = input(false);
}

async function button(template: string): Promise<HTMLElement> {
	await render(template, { imports: [BrnButton] });
	return screen.getByTestId('button');
}

async function focusByKeyboard(element: HTMLElement): Promise<void> {
	await userEvent.keyboard('{Shift}');
	element.focus();
}

describe('BrnButton, ng-primitives button tests', () => {
	it('should set the disabled attribute when disabled [ngbtn-5]', async () => {
		const element = await button(`<button data-testid="button" brnButton [disabled]="true"></button>`);
		expect(element).toHaveAttribute('disabled');
	});

	it('should not set the disabled attribute when not disabled [ngbtn-6]', async () => {
		const element = await button(`<button data-testid="button" brnButton></button>`);
		expect(element).not.toHaveAttribute('disabled');
	});

	it('should not set the disabled attribute when not a button [ngbtn-7]', async () => {
		const element = await button(`<a data-testid="button" brnButton [disabled]="true"></a>`);
		expect(element).not.toHaveAttribute('disabled');
	});

	it('should set aria-disabled but not the native disabled attribute when focusable when disabled [ngbtn-8]', async () => {
		const element = await button(`<button data-testid="button" brnButton disabled focusableWhenDisabled></button>`);
		expect(element).toHaveAttribute('aria-disabled', 'true');
		expect(element).not.toHaveAttribute('disabled');
	});

	it('should not set aria-disabled when not disabled [ngbtn-9]', async () => {
		const element = await button(`<button data-testid="button" brnButton></button>`);
		expect(element).not.toHaveAttribute('aria-disabled');
	});

	it('should not set aria-disabled when fully disabled on a native button [ngbtn-10]', async () => {
		const element = await button(`<button data-testid="button" brnButton [disabled]="true"></button>`);
		expect(element).not.toHaveAttribute('aria-disabled');
	});

	it('should set aria-disabled when fully disabled on a non-native host [ngbtn-11]', async () => {
		const element = await button(`<a data-testid="button" brnButton [disabled]="true"></a>`);
		expect(element).toHaveAttribute('aria-disabled', 'true');
	});

	it('should set aria-disabled when focusable when disabled on a non-native host [ngbtn-12]', async () => {
		const element = await button(`<a data-testid="button" brnButton disabled focusableWhenDisabled></a>`);
		expect(element).toHaveAttribute('aria-disabled', 'true');
	});

	it('should keep a focusable-when-disabled button in the tab order [ngbtn-13]', async () => {
		const element = await button(`<button data-testid="button" brnButton disabled focusableWhenDisabled></button>`);
		await userEvent.keyboard('{Tab}');
		expect(element).toHaveFocus();
	});

	it('should set the data-disabled attribute when disabled [ngbtn-14]', async () => {
		const element = await button(`<button data-testid="button" brnButton [disabled]="true"></button>`);
		expect(element).toHaveAttribute('data-disabled', '');
	});

	it('should set an empty data-disabled, as Base UI, when focusable when disabled [ngbtn-15]', async () => {
		const element = await button(`<button data-testid="button" brnButton disabled focusableWhenDisabled></button>`);
		expect(element).toHaveAttribute('data-disabled', '');
	});

	it('should not set the data-disabled attribute when not disabled [ngbtn-16]', async () => {
		const element = await button(`<button data-testid="button" brnButton></button>`);
		expect(element).not.toHaveAttribute('data-disabled');
	});

	it('should update the data-disabled attribute when disabled changes [ngbtn-17]', async () => {
		const { fixture } = await render(ButtonHost, { inputs: { isDisabled: false } });
		const element = screen.getByRole('button');
		expect(element).not.toHaveAttribute('data-disabled');
		expect(element).not.toHaveAttribute('disabled');

		fixture.componentRef.setInput('isDisabled', true);
		fixture.detectChanges();

		expect(element).toHaveAttribute('data-disabled');
		expect(element).toHaveAttribute('disabled');
	});

	it('should add the data-focus-visible attribute when focused by keyboard [ngbtn-20]', async () => {
		const element = await button(`<button data-testid="button" brnButton>Test</button>`);
		await userEvent.keyboard('{Tab}');
		await vi.waitFor(() => expect(element).toHaveAttribute('data-focus-visible', ''));
	});

	it('should remove the data-focus-visible attribute when not focused [ngbtn-21]', async () => {
		const element = await button(`<button data-testid="button" brnButton>Test</button>`);
		await userEvent.keyboard('{Tab}');
		await vi.waitFor(() => expect(element).toHaveAttribute('data-focus-visible', ''));
		element.blur();
		await vi.waitFor(() => expect(element).not.toHaveAttribute('data-focus-visible'));
	});

	it('should not set data-focus-visible when focused by a pointer', async () => {
		const element = await button(`<button data-testid="button" brnButton>Test</button>`);
		await userEvent.click(element);
		expect(element).toHaveFocus();
		expect(element).not.toHaveAttribute('data-focus-visible');
	});

	it('should not add the data-focus-visible attribute when disabled [ngbtn-25]', async () => {
		const element = await button(
			`<a data-testid="button" brnButton href="#" [disabled]="true">Test</a>
			<a data-testid="control" brnButton href="#">Control</a>`,
		);
		const control = screen.getByTestId('control');
		await focusByKeyboard(control);
		await vi.waitFor(() => expect(control).toHaveAttribute('data-focus-visible', ''));

		await focusByKeyboard(element);
		expect(element).toHaveFocus();
		await new Promise((resolve) => requestAnimationFrame(resolve));
		expect(element).not.toHaveAttribute('data-focus-visible');
	});

	it('should still add the data-focus-visible attribute when focusable when disabled [ngbtn-29]', async () => {
		const element = await button(`<button data-testid="button" brnButton disabled focusableWhenDisabled>Test</button>`);
		await userEvent.keyboard('{Tab}');
		expect(element).toHaveFocus();
		await vi.waitFor(() => expect(element).toHaveAttribute('data-focus-visible', ''));
	});
});
