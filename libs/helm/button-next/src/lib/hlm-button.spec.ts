import { ChangeDetectionStrategy, Component } from '@angular/core';
import { fireEvent, render, screen } from '@testing-library/angular';
import { HlmButton } from './hlm-button';
import { provideBrnButtonConfig } from './hlm-button.token';

@Component({
	imports: [HlmButton],
	providers: [provideBrnButtonConfig({ variant: 'outline', size: 'sm' })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button hlmBtn data-testid="configured">Configured</button>
		<button hlmBtn data-testid="overridden" variant="ghost" size="lg">Overridden</button>
	`,
})
class ConfiguredHost {}

describe('HlmButton (next)', () => {
	describe('the reusable component', () => {
		it('adds data-hover on pointer enter and removes it on pointer leave [ngbtn-1]', async () => {
			await render(`<button hlmBtn>Click me</button>`, { imports: [HlmButton] });
			const button = screen.getByRole('button');
			expect(button).not.toHaveAttribute('data-hover');
			fireEvent.pointerEnter(button);
			expect(button).toHaveAttribute('data-hover');
			fireEvent.pointerLeave(button);
			expect(button).not.toHaveAttribute('data-hover');
		});

		it('adds data-press on pointer down and removes it on pointer up [ngbtn-2]', async () => {
			await render(`<button hlmBtn>Click me</button>`, { imports: [HlmButton] });
			const button = screen.getByRole('button');
			expect(button).not.toHaveAttribute('data-press');
			fireEvent.pointerDown(button);
			expect(button).toHaveAttribute('data-press');
			fireEvent.pointerUp(button);
			expect(button).not.toHaveAttribute('data-press');
		});

		it('does not add data-hover when disabled [ngbtn-3]', async () => {
			await render(`<button hlmBtn disabled>Click me</button>`, { imports: [HlmButton] });
			const button = screen.getByRole('button');
			fireEvent.pointerEnter(button);
			expect(button).not.toHaveAttribute('data-hover');
		});

		it('does not add data-press when disabled [ngbtn-4]', async () => {
			await render(`<button hlmBtn disabled>Click me</button>`, { imports: [HlmButton] });
			const button = screen.getByRole('button');
			fireEvent.pointerDown(button);
			expect(button).not.toHaveAttribute('data-press');
		});
	});

	it('forwards disabled from HlmButton to BrnButton [ng-btn-5]', async () => {
		await render(`<button hlmBtn disabled>Save</button>`, { imports: [HlmButton] });
		const button = screen.getByRole('button');
		expect(button).toBeDisabled();
		expect(button).toHaveAttribute('data-disabled', '');
		expect(button).toHaveAttribute('data-slot', 'button');
	});

	it('takes the default variant and size from provideBrnButtonConfig [ng-btn-6]', async () => {
		await render(ConfiguredHost);
		const button = screen.getByTestId('configured');
		expect(button).toHaveClass('spartan-button-variant-outline', 'spartan-button-size-sm');
	});

	it('lets the variant and size inputs override the config [ng-btn-7]', async () => {
		await render(ConfiguredHost);
		const button = screen.getByTestId('overridden');
		expect(button).toHaveClass('spartan-button-variant-ghost', 'spartan-button-size-lg');
		expect(button).not.toHaveClass('spartan-button-variant-outline');
	});

	it('forwards focusableWhenDisabled, nativeButton, pending and type', async () => {
		await render(
			`<span hlmBtn [nativeButton]="false" disabled focusableWhenDisabled>Span</span>
			<button hlmBtn pending type="submit">Pending</button>`,
			{ imports: [HlmButton] },
		);
		const span = screen.getByRole('button', { name: 'Span' });
		expect(span).toHaveAttribute('role', 'button');
		expect(span).toHaveAttribute('aria-disabled', 'true');
		expect(span).toHaveAttribute('tabindex', '0');
		const pending = screen.getByRole('button', { name: 'Pending' });
		expect(pending).toHaveAttribute('data-pending', '');
		expect(pending).toHaveAttribute('type', 'submit');
	});

	it('forwards tabindex and id through the host directive', async () => {
		await render(
			`<button hlmBtn tabindex="-1" id="save-button">Save</button>
			<span hlmBtn [nativeButton]="false" [tabindex]="3">Span</span>`,
			{ imports: [HlmButton] },
		);
		const save = screen.getByRole('button', { name: 'Save' });
		expect(save).toHaveAttribute('tabindex', '-1');
		expect(save).toHaveAttribute('id', 'save-button');
		expect(screen.getByRole('button', { name: 'Span' })).toHaveAttribute('tabindex', '3');
	});

	it('dims a disabled link and a focusable disabled button without taking their pointer events (helm-disabled-styles)', async () => {
		await render(
			`<button hlmBtn disabled>Native</button>
			<button hlmBtn disabled focusableWhenDisabled>Focusable</button>
			<a hlmBtn href="#" disabled>Link</a>`,
			{ imports: [HlmButton] },
		);
		const native = screen.getByRole('button', { name: 'Native' });
		expect(native).toBeDisabled();
		expect(native).toHaveClass('disabled:pointer-events-none', 'disabled:opacity-50');
		const focusable = screen.getByRole('button', { name: 'Focusable' });
		focusable.focus();
		expect(focusable).toHaveFocus();
		for (const element of [focusable, screen.getByRole('link')]) {
			expect(element).not.toHaveAttribute('disabled');
			expect(element).toHaveAttribute('data-disabled', '');
			expect(element).toHaveClass('data-disabled:opacity-50');
			expect(element).not.toHaveClass('data-disabled:pointer-events-none');
		}
	});

	it('defaults the type of a native button to button', async () => {
		await render(`<button hlmBtn>Plain</button><a hlmBtn href="#">Link</a>`, { imports: [HlmButton] });
		expect(screen.getByRole('button')).toHaveAttribute('type', 'button');
		expect(screen.getByRole('link')).not.toHaveAttribute('type');
	});
});
