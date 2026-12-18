import { ChangeDetectionStrategy, Component, getDebugNode, input, type OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { provideBrnFieldConfig } from '@spartan-ng/brain/field-next';
import { render, type RenderResult, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { HlmInput } from './hlm-input';

@Component({
	selector: 'hlm-input-mock',
	imports: [HlmInput, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form [formGroup]="form">
			<input hlmInput formControlName="testField" [class]="userClass()" />
		</form>
	`,
})
class HlmInputMock implements OnInit {
	public readonly userClass = input('');
	public readonly required = input(true);

	public form = new FormGroup({
		testField: new FormControl(''),
	});

	ngOnInit() {
		if (this.required()) {
			this.form.get('testField')?.setValidators([Validators.required]);
		}
	}
}

async function settle(r: RenderResult<HlmInputMock>): Promise<void> {
	r.fixture.detectChanges();
	await r.fixture.whenStable();
}

describe('HlmInputDirective', () => {
	let r: RenderResult<HlmInputMock>;
	let input: HTMLInputElement;

	describe('Error state and styling', () => {
		beforeEach(async () => {
			r = await render(HlmInputMock);
			input = r.container.querySelector('input')!;
		});

		it('should not show error state initially for untouched invalid field [old-inp-11]', async () => {
			await settle(r);

			const form = r.fixture.componentInstance.form;
			expect(form.get('testField')?.invalid).toBe(true);
			expect(form.get('testField')?.touched).toBe(false);

			expect(input.classList.contains('border-destructive')).toBe(false);
			expect(input).not.toHaveAttribute('aria-invalid');
			expect(input).not.toHaveAttribute('data-matches-spartan-invalid');
			expect(input).not.toHaveAttribute('data-touched');
		});

		it('should show error state when field is invalid and touched [old-inp-12]', async () => {
			const control = r.fixture.componentInstance.form.get('testField')!;

			control.markAsTouched();
			await settle(r);

			expect(control.invalid).toBe(true);
			expect(control.touched).toBe(true);
			expect(input).toHaveAttribute('data-invalid', '');
			expect(input).toHaveAttribute('data-touched', '');
			expect(input).toHaveAttribute('aria-invalid', 'true');
		});

		it('should clear error state when field becomes valid [old-inp-14]', async () => {
			const control = r.fixture.componentInstance.form.get('testField')!;

			control.markAsTouched();
			await settle(r);
			expect(input).toHaveAttribute('data-invalid', '');

			control.setValue('valid value');
			await settle(r);

			expect(control.valid).toBe(true);
			expect(input).not.toHaveAttribute('data-invalid');
			expect(input).not.toHaveAttribute('aria-invalid');
		});

		it('should maintain error state when switching between touched and dirty states [old-inp-16]', async () => {
			const control = r.fixture.componentInstance.form.get('testField')!;

			control.markAsTouched();
			await settle(r);
			expect(input).toHaveAttribute('aria-invalid', 'true');

			control.markAsDirty();
			await settle(r);
			expect(input).toHaveAttribute('aria-invalid', 'true');
			expect(input).toHaveAttribute('data-dirty', '');
			expect(input).toHaveAttribute('data-touched', '');

			control.markAsUntouched();
			await settle(r);
			expect(control.dirty).toBe(true);
			expect(control.touched).toBe(false);
			expect(control.invalid).toBe(true);
			expect(input).toHaveAttribute('data-dirty', '');
			expect(input).not.toHaveAttribute('data-touched');
		});

		it('should update error state on ngDoCheck [old-inp-19]', async () => {
			const control = r.fixture.componentInstance.form.get('testField')!;

			control.markAsTouched();
			r.fixture.detectChanges();

			expect(input).toHaveAttribute('data-invalid', '');
		});
	});

	describe('Error state of a dirty field', () => {
		beforeEach(async () => {
			r = await render(HlmInputMock, { providers: [provideBrnFieldConfig({ validationMode: 'onChange' })] });
			input = r.container.querySelector('input')!;
		});

		it('should show error state when field is invalid and dirty [old-inp-13]', async () => {
			const control = r.fixture.componentInstance.form.get('testField')!;
			await settle(r);
			expect(input).not.toHaveAttribute('data-invalid');

			control.markAsDirty();
			await settle(r);

			expect(control.invalid).toBe(true);
			expect(control.dirty).toBe(true);
			expect(input).toHaveAttribute('data-invalid', '');
			expect(input).toHaveAttribute('data-dirty', '');
		});

		it('should show error state when field is invalid and dirty [old-inp-15]', async () => {
			const control = r.fixture.componentInstance.form.get('testField')!;

			control.markAsDirty();
			await settle(r);

			expect(control.invalid).toBe(true);
			expect(control.dirty).toBe(true);
			expect(input).toHaveAttribute('data-invalid', '');
			expect(input).toHaveAttribute('data-dirty', '');

			control.markAsTouched();
			await settle(r);

			expect(input).toHaveAttribute('data-touched', '');
			expect(input).toHaveAttribute('data-matches-spartan-invalid', 'true');
		});
	});

	describe('Base styling', () => {
		beforeEach(async () => {
			r = await render(HlmInputMock);
			input = r.container.querySelector('input')!;
		});

		it('should merge user classes [old-inp-17]', async () => {
			await r.rerender({ componentInputs: { userClass: 'custom-class' } });
			await settle(r);
			await expect.element(input).toHaveClass('custom-class', 'spartan-input');
		});

		it('carries the styled layer: slot, classes and no state before interaction', async () => {
			await settle(r);
			expect(input).toHaveAttribute('data-slot', 'input');
			await expect.element(input).toHaveClass('spartan-input', 'w-full', 'min-w-0', 'outline-none');
			expect(input.id).toBeTruthy();
			expect(input).not.toHaveAttribute('data-touched');
			expect(input).not.toHaveAttribute('data-dirty');
		});
	});

	describe('Form integration', () => {
		it('should work with valid fields [old-inp-18]', async () => {
			r = await render(HlmInputMock, { componentInputs: { required: false } });
			input = r.container.querySelector('input')!;

			const control = r.fixture.componentInstance.form.get('testField')!;
			control.markAsTouched();
			control.setValue('test value');
			await settle(r);

			expect(control.valid).toBe(true);
			expect(input).not.toHaveAttribute('data-invalid');
			expect(input.value).toBe('test value');
		});
	});
});

describe('HlmInput, inputs bound through the directive', () => {
	it('passes a bound id, name, disabled, forceInvalid and aria ids to the field control', async () => {
		const valueChange = vi.fn();
		await render(
			`<input
				hlmInput
				[id]="'email'"
				[name]="'email-name'"
				[disabled]="disabled"
				[forceInvalid]="true"
				[aria-labelledby]="'label-id'"
				[aria-describedby]="'help-id'"
				(valueChange)="valueChange($event)"
			/>
			<input hlmInput [aria-invalid]="true" aria-label="Other" />`,
			{ imports: [HlmInput], componentProperties: { disabled: false, valueChange } },
		);
		const [input, other] = screen.getAllByRole('textbox') as [HTMLInputElement, HTMLInputElement];

		expect(input).toHaveAttribute('id', 'email');
		expect(input).toHaveAttribute('name', 'email-name');
		expect(input).toHaveAttribute('aria-invalid', 'true');
		expect(input).toHaveAttribute('aria-labelledby', 'label-id');
		expect(input).toHaveAttribute('aria-describedby', 'help-id');
		expect(other).toHaveAttribute('aria-invalid', 'true');

		await userEvent.type(input, 'a');
		expect(valueChange).toHaveBeenCalledWith('a');
	});

	it('disables the input through a bound disabled', async () => {
		await render(`<input hlmInput [disabled]="true" />`, { imports: [HlmInput] });
		expect(screen.getByRole('textbox')).toBeDisabled();
	});
});

interface ForwardedHost {
	readonly host: string;
	readonly open: string;
	readonly close: string;
}

const FORWARDED_HOSTS: readonly ForwardedHost[] = [
	{ host: 'input', open: '<input hlmInput', close: ' />' },
	{ host: 'textarea', open: '<textarea hlmInput', close: '></textarea>' },
];

describe.each(FORWARDED_HOSTS)('HlmInput, inputs and outputs forwarded on $host', ({ open, close }) => {
	const control = () => screen.getByRole<HTMLInputElement | HTMLTextAreaElement>('textbox');
	const renderControl = (bindings: string, componentProperties: Record<string, unknown>) =>
		render(`${open} ${bindings}${close}`, { imports: [HlmInput], componentProperties });

	it.each([
		{ name: 'id', attribute: 'id' },
		{ name: 'name', attribute: 'name' },
		{ name: 'aria-labelledby', attribute: 'aria-labelledby' },
		{ name: 'aria-describedby', attribute: 'aria-describedby' },
	])('forwards $name and follows its changes', async ({ name, attribute }) => {
		const { rerender } = await renderControl(`[${name}]="value"`, { value: 'first' });
		expect(control()).toHaveAttribute(attribute, 'first');

		await rerender({ componentProperties: { value: 'second' } });
		expect(control()).toHaveAttribute(attribute, 'second');
	});

	it('forwards disabled and follows its changes', async () => {
		const { rerender } = await renderControl('[disabled]="value"', { value: true });
		expect(control()).toBeDisabled();
		expect(control()).toHaveAttribute('data-disabled', '');

		await rerender({ componentProperties: { value: false } });
		expect(control()).toBeEnabled();
		expect(control()).not.toHaveAttribute('data-disabled');
	});

	it('forwards aria-invalid without marking the field invalid', async () => {
		const { rerender } = await renderControl('[aria-invalid]="value"', { value: true });
		expect(control()).toHaveAttribute('aria-invalid', 'true');
		expect(control()).not.toHaveAttribute('data-matches-spartan-invalid');

		await rerender({ componentProperties: { value: false } });
		expect(control()).not.toHaveAttribute('aria-invalid');
	});

	it('forwards forceInvalid and follows its changes', async () => {
		const { rerender } = await renderControl('[forceInvalid]="value"', { value: true });
		expect(control()).toHaveAttribute('aria-invalid', 'true');
		expect(control()).toHaveAttribute('data-matches-spartan-invalid', 'true');

		await rerender({ componentProperties: { value: false } });
		expect(control()).not.toHaveAttribute('aria-invalid');
		expect(control()).not.toHaveAttribute('data-matches-spartan-invalid');
	});

	it('forwards valueChange and valueChangeDetails', async () => {
		const valueChange = vi.fn();
		const valueChangeDetails = vi.fn();
		await renderControl('(valueChange)="valueChange($event)" (valueChangeDetails)="valueChangeDetails($event)"', {
			valueChange,
			valueChangeDetails,
		});

		await userEvent.type(control(), 'a');

		expect(valueChange).toHaveBeenCalledExactlyOnceWith('a');
		expect(valueChangeDetails).toHaveBeenCalledExactlyOnceWith(
			expect.objectContaining({ value: 'a', reason: 'none', event: expect.any(Event) }),
		);
	});

	it('exposes the state of the control it composes through hlmInput', async () => {
		await renderControl('#field="hlmInput" id="email" forceInvalid disabled', {});
		const directive = getDebugNode(control())!.injector.get(HlmInput);

		expect(directive.controlId()).toBe('email');
		expect(directive.labelableId()).toBe('email');
		expect(directive.invalid()).toBe(true);
		expect(directive.disabled()).toBe(true);
		expect(directive.control.focusTarget()).toBe(control());
	});
});
