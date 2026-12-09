import { DestroyRef, Directive, inject, input, type OnInit } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { BrnFieldImports } from '../index';
import { BrnFieldBinding } from './brn-field-binding';

@Directive({
	selector: '[brnTestSurface]',
	hostDirectives: [BrnFieldBinding],
	host: {
		'[id]': 'surfaceId()',
		'[attr.aria-labelledby]': '_binding.labelId()',
		tabindex: '0',
	},
})
class Surface implements OnInit {
	protected readonly _binding = inject(BrnFieldBinding);
	public readonly surfaceId = input.required<string>({ alias: 'brnTestSurface' });
	protected readonly _teardown = inject(DestroyRef).onDestroy(() => {
		this._binding.labelable?.send({ type: 'control-id-unregistered', source: this.surfaceId() });
	});

	ngOnInit(): void {
		this._binding.labelable?.send({ type: 'control-id-registered', source: this.surfaceId(), id: this.surfaceId() });
	}
}

const imports = [...BrnFieldImports, ReactiveFormsModule, Surface];

const WITH_CONTROL = `<div brnField validationMode="onBlur">
	<label brnFieldLabel data-testid="label">Test Label</label>
	<input [formControl]="control" brnFieldControl />
</div>`;

function fieldWith(control: string): string {
	return `<div brnField>
		<label id="test-label" brnFieldLabel data-testid="label">Test Label</label>
		${control}
	</div>`;
}

function spyOnConsoleError() {
	return vi
		.spyOn(console, 'error')
		.mockName('console.error')
		.mockImplementation(() => undefined);
}

describe('BrnFieldLabel, ng-primitives NgpLabel', () => {
	it('should initialize with correct attributes [ngfld-94]', async () => {
		await render(`<label brnFieldLabel data-testid="label">Test Label</label>`, { imports });
		const label = screen.getByTestId('label');
		expect(label).toBeInTheDocument();
		expect(label).toHaveAttribute('id');
		expect(label.getAttribute('id')).toMatch(/^brn-field-label\S*-\d+$/);
	});

	it('should use provided ID when specified [ngfld-95]', async () => {
		await render(`<label brnFieldLabel id="custom-label" data-testid="label">Test Label</label>`, { imports });
		expect(screen.getByTestId('label')).toHaveAttribute('id', 'custom-label');
	});

	it('should register with form field when label is present [ngfld-96]', async () => {
		await render(fieldWith(`<input brnFieldControl />`), { imports });
		expect(screen.getByRole('textbox')).toHaveAttribute('aria-labelledby', 'test-label');
	});

	it('should unregister from form field when label is removed [ngfld-97]', async () => {
		const view = await render(
			`<div brnField>
				@if (showLabel) {
					<label id="test-label" brnFieldLabel>Test Label</label>
				}
				<input brnFieldControl />
			</div>`,
			{ imports, componentProperties: { showLabel: true } },
		);
		const input = screen.getByRole('textbox');
		expect(input).toHaveAttribute('aria-labelledby', 'test-label');

		await view.rerender({ componentProperties: { showLabel: false } });
		await view.fixture.whenStable();
		expect(input).not.toHaveAttribute('aria-labelledby');
	});

	it('should reflect form field status in data attributes [ngfld-98]', async () => {
		const control = new FormControl('', {
			validators: [(tested) => (tested.value ? null : { required: true })],
		});
		const { fixture } = await render(WITH_CONTROL, { imports, componentProperties: { control } });
		const label = screen.getByTestId('label');
		expect(label).not.toHaveAttribute('data-invalid');
		expect(label).not.toHaveAttribute('data-valid');
		expect(label).not.toHaveAttribute('data-touched');

		control.markAsTouched();
		fixture.detectChanges();
		await fixture.whenStable();
		expect(label).toHaveAttribute('data-touched', '');
		expect(label).toHaveAttribute('data-invalid', '');
		expect(label).not.toHaveAttribute('data-valid');

		const input = screen.getByRole<HTMLInputElement>('textbox');
		input.value = 'test';
		input.dispatchEvent(new Event('input'));
		fixture.detectChanges();
		await fixture.whenStable();
		expect(label).toHaveAttribute('data-valid', '');
		expect(label).toHaveAttribute('data-dirty', '');
		expect(label).not.toHaveAttribute('data-invalid');
	});

	it('should show disabled status when form control is disabled [ngfld-99]', async () => {
		await render(WITH_CONTROL, {
			imports,
			componentProperties: { control: new FormControl({ value: '', disabled: true }) },
		});
		expect(screen.getByTestId('label')).toHaveAttribute('data-disabled', '');
	});

	it('should set htmlFor attribute to form control ID when in form field [ngfld-100]', async () => {
		await render(fieldWith(`<input id="test-control" brnFieldControl />`), { imports });
		expect(screen.getByTestId('label')).toHaveAttribute('for', 'test-control');
	});

	it('should not set htmlFor attribute when no form control is present [ngfld-101]', async () => {
		await render(fieldWith(''), { imports });
		expect(screen.getByTestId('label')).not.toHaveAttribute('for');
	});

	it('should handle click events on HTML label elements [ngfld-102]', async () => {
		const user = userEvent.setup();
		await render(fieldWith(`<input id="test-control" brnFieldControl />`), { imports });
		const input = screen.getByRole('textbox');
		expect(input).not.toHaveFocus();

		await user.click(screen.getByTestId('label'));
		expect(input).toHaveFocus();
	});

	it('should handle click events for checkbox inputs [ngfld-103]', async () => {
		const user = userEvent.setup();
		await render(fieldWith(`<input id="test-control" brnFieldControl type="checkbox" />`), { imports });
		const input = screen.getByRole<HTMLInputElement>('checkbox');
		expect(input.checked).toBe(false);

		await user.click(screen.getByTestId('label'));
		expect(input.checked).toBe(true);
		expect(input).toHaveFocus();
	});

	it('should handle click events for radio inputs [ngfld-104]', async () => {
		const user = userEvent.setup();
		await render(fieldWith(`<input id="test-control" brnFieldControl type="radio" />`), { imports });
		const input = screen.getByRole<HTMLInputElement>('radio');
		expect(input.checked).toBe(false);

		await user.click(screen.getByTestId('label'));
		expect(input.checked).toBe(true);
		expect(input).toHaveFocus();
	});

	it('should handle click events for elements with role="checkbox" [ngfld-105]', async () => {
		const user = userEvent.setup();
		await render(
			`<div brnField>
				<div id="test-label" brnFieldLabel nativeLabel="false" data-testid="label">Test Label</div>
				<div brnTestSurface="test-control" role="checkbox" aria-checked="false"></div>
			</div>`,
			{ imports },
		);
		const label = screen.getByTestId('label');
		const control = screen.getByRole('checkbox');
		const clicked = vi.fn();
		control.addEventListener('click', clicked);
		expect(label).not.toHaveAttribute('for');
		expect(control).toHaveAttribute('aria-labelledby', 'test-label');

		await user.click(label);
		expect(control).toHaveFocus();
		expect(clicked).not.toHaveBeenCalled();
	});

	it('should not trigger click on aria-disabled elements [ngfld-106]', async () => {
		const user = userEvent.setup();
		await render(
			`<div brnField>
				<div id="test-label" brnFieldLabel nativeLabel="false" data-testid="label">Test Label</div>
				<div brnTestSurface="test-control" aria-disabled="true" data-testid="control"></div>
			</div>`,
			{ imports },
		);
		const control = screen.getByTestId('control');
		const clicked = vi.fn();
		control.addEventListener('click', clicked);

		await user.click(screen.getByTestId('label'));
		expect(clicked).not.toHaveBeenCalled();
		expect(control).toHaveFocus();
	});

	it('should work without a form field parent [ngfld-107]', async () => {
		await render(`<label brnFieldLabel data-testid="label">Standalone Label</label>`, { imports });
		const label = screen.getByTestId('label');
		expect(label).toBeInTheDocument();
		expect(label).toHaveAttribute('id');
		expect(label).not.toHaveAttribute('for');
		expect(label).not.toHaveAttribute('data-invalid');
		expect(label).not.toHaveAttribute('data-valid');
	});

	it('should handle click when target element is not found [ngfld-108]', async () => {
		const user = userEvent.setup();
		const errors = spyOnConsoleError();
		await render(
			`<div brnField>
				<label id="test-label" brnFieldLabel data-testid="label">Test Label</label>
				<div brnFieldLabel nativeLabel="false" for="missing" data-testid="plain-label">Other Label</div>
			</div>`,
			{ imports },
		);

		await user.click(screen.getByTestId('label'));
		await user.click(screen.getByTestId('plain-label'));
		expect(errors).not.toHaveBeenCalled();
		expect(document.body).toHaveFocus();
		errors.mockRestore();
	});
});
