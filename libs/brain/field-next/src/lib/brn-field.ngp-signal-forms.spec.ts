import { ChangeDetectionStrategy, Component, resource, signal } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { disabled, form, FormField, minLength, required, validateAsync } from '@angular/forms/signals';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { BrnFieldImports } from '../index';

@Component({
	imports: [BrnFieldImports, FormField],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField validationMode="onBlur" data-testid="field">
			<label id="name-label" brnFieldLabel data-testid="label">Name</label>
			<input id="name-control" [formField]="f.name" brnFieldControl data-testid="control" />
			<p id="name-description" brnFieldDescription data-testid="description">Your full name</p>
			<p id="name-required" brnFieldError match="required" data-testid="error-required">Required</p>
			<p id="name-min" brnFieldError match="minLength" data-testid="error-minlength">Too short</p>
		</div>
		<button type="button">Elsewhere</button>
	`,
})
class FullHost {
	public readonly model = signal({ name: '' });
	public readonly f = form(this.model, (path) => {
		required(path.name);
		minLength(path.name, 3);
	});
}

@Component({
	imports: [BrnFieldImports, FormField],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField data-testid="field">
			<input [formField]="f.name" brnFieldControl data-testid="control" />
		</div>
	`,
})
class DisabledHost {
	public readonly model = signal({ name: 'Ada' });
	public readonly f = form(this.model, (path) => {
		disabled(path.name);
	});
}

@Component({
	imports: [BrnFieldImports, FormField],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField validationMode="onBlur" #field="brnField" data-testid="field">
			<input [formField]="f.name" brnFieldControl data-testid="control" />
			<output data-testid="kind">{{ field.validity().kind }}</output>
		</div>
	`,
})
class AsyncHost {
	public readonly release = signal<() => void>(() => undefined);
	public readonly model = signal({ name: 'Ada' });
	public readonly f = form(this.model, (path) => {
		validateAsync(path.name, {
			params: (context) => context.value(),
			factory: (params) =>
				resource({
					params: () => params(),
					loader: () =>
						new Promise<boolean>((resolve) => {
							this.release.set(() => {
								resolve(true);
							});
						}),
				}),
			onError: () => [],
			onSuccess: () => [],
		});
	});
}

@Component({
	imports: [BrnFieldImports, FormField],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField validationMode="onBlur" data-testid="field">
			<input [formField]="useSecond() ? f.last : f.first" brnFieldControl data-testid="control" />
		</div>
	`,
})
class SwapHost {
	public readonly useSecond = signal(false);
	public readonly model = signal({ first: 'Ada', last: '' });
	public readonly f = form(this.model, (path) => {
		required(path.last);
	});
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	fixture.detectChanges();
	await fixture.whenStable();
}

async function setup() {
	const user = userEvent.setup();
	const { fixture } = await render(FullHost);
	await fixture.whenStable();
	const host = fixture.componentInstance;
	const control = screen.getByTestId('control');
	const leave = async () => {
		await user.click(control);
		await user.tab();
		await settle(fixture);
	};
	const setName = async (name: string) => {
		host.model.set({ name });
		await settle(fixture);
	};
	const hides = async (testId: string) => {
		await vi.waitFor(() => {
			fixture.detectChanges();
			expect(screen.getByTestId(testId)).toHaveAttribute('hidden');
		});
	};
	return { user, fixture, host, control, leave, setName, hides, field: screen.getByTestId('field') };
}

describe('field parts with signal forms, ng-primitives form-field primitives with signal forms', () => {
	describe('BrnField status tracking', () => {
		it('should reflect the initial invalid state of the field [ngfld-118]', async () => {
			const { field, host, leave } = await setup();
			expect(host.f.name().invalid()).toBe(true);
			expect(field).not.toHaveAttribute('data-invalid');
			expect(field).not.toHaveAttribute('data-valid');
			expect(field).not.toHaveAttribute('data-touched');
			expect(field).not.toHaveAttribute('data-dirty');

			await leave();
			expect(field).toHaveAttribute('data-invalid', '');
			expect(field).toHaveAttribute('data-touched', '');
			expect(field).not.toHaveAttribute('data-valid');
			expect(field).not.toHaveAttribute('data-dirty');
		});

		it('should become valid when the model satisfies the validators [ngfld-119]', async () => {
			const { field, leave, setName } = await setup();
			await leave();
			expect(field).toHaveAttribute('data-invalid', '');

			await setName('Ada');
			expect(field).toHaveAttribute('data-valid', '');
			expect(field).not.toHaveAttribute('data-invalid');
		});

		it('should become dirty and valid as the user types [ngfld-120]', async () => {
			const { user, fixture, field, control } = await setup();
			await user.type(control, 'Ada');
			await settle(fixture);
			expect(field).toHaveAttribute('data-dirty', '');
			expect(field).not.toHaveAttribute('data-valid');
			expect(field).not.toHaveAttribute('data-invalid');

			await user.tab();
			await settle(fixture);
			expect(field).toHaveAttribute('data-dirty', '');
			expect(field).toHaveAttribute('data-valid', '');
			expect(field).not.toHaveAttribute('data-invalid');
		});

		it('should become touched when the control is blurred [ngfld-121]', async () => {
			const { field, host, leave } = await setup();
			expect(field).not.toHaveAttribute('data-touched');

			await leave();
			expect(host.f.name().touched()).toBe(true);
			expect(field).toHaveAttribute('data-touched', '');
		});

		it('should reflect a disabled field [ngfld-122]', async () => {
			const { fixture } = await render(DisabledHost);
			await fixture.whenStable();
			expect(screen.getByTestId('field')).toHaveAttribute('data-disabled', '');
		});

		it('should reflect a pending async validator [ngfld-123]', async () => {
			const { fixture } = await render(AsyncHost);
			const host = fixture.componentInstance;
			const field = screen.getByTestId('field');
			host.f.name().markAsTouched();

			await vi.waitFor(() => {
				fixture.detectChanges();
				expect(screen.getByTestId('kind')).toHaveTextContent('pending');
			});
			expect(host.f.name().pending()).toBe(true);
			expect(field).toHaveAttribute('data-touched', '');
			expect(field).not.toHaveAttribute('data-pending');
			expect(field).not.toHaveAttribute('data-valid');
			expect(field).not.toHaveAttribute('data-invalid');

			host.release()();
			await vi.waitFor(() => {
				fixture.detectChanges();
				expect(field).toHaveAttribute('data-valid', '');
			});
			expect(screen.getByTestId('kind')).toHaveTextContent('valid');
		});

		it('should track the newly bound field when the binding is swapped [ngfld-124]', async () => {
			const { fixture } = await render(SwapHost);
			const host = fixture.componentInstance;
			const field = screen.getByTestId('field');
			host.f.first().markAsTouched();
			host.f.last().markAsTouched();
			await settle(fixture);
			expect(field).toHaveAttribute('data-valid', '');

			host.useSecond.set(true);
			await settle(fixture);
			expect(field).toHaveAttribute('data-invalid', '');
			expect(field).not.toHaveAttribute('data-valid');
		});
	});

	describe('BrnFieldControl', () => {
		it('should mirror the field status on the control [ngfld-125]', async () => {
			const { control, leave, setName } = await setup();
			expect(control).not.toHaveAttribute('data-invalid');
			expect(control).not.toHaveAttribute('data-dirty');

			await leave();
			expect(control).toHaveAttribute('data-invalid', '');
			expect(control).toHaveAttribute('data-touched', '');
			expect(control).not.toHaveAttribute('data-dirty');

			await setName('Ada');
			expect(control).toHaveAttribute('data-valid', '');
			expect(control).not.toHaveAttribute('data-invalid');
		});

		it('should only advertise aria-invalid once the field is touched [ngfld-126]', async () => {
			const { control, leave } = await setup();
			expect(control).not.toHaveAttribute('aria-invalid');

			await leave();
			expect(control).toHaveAttribute('aria-invalid', 'true');
		});

		it('should drop aria-invalid once the field becomes valid [ngfld-127]', async () => {
			const { control, leave, setName } = await setup();
			await leave();
			expect(control).toHaveAttribute('aria-invalid', 'true');

			await setName('Ada');
			expect(control).not.toHaveAttribute('aria-invalid');
		});

		it('should disable the control when the field is disabled [ngfld-128]', async () => {
			const { fixture } = await render(DisabledHost);
			await fixture.whenStable();
			const control = screen.getByTestId('control');
			expect(control).toBeDisabled();
			expect(control).toHaveAttribute('data-disabled', '');
		});
	});

	describe('BrnFieldLabel', () => {
		it('should associate the label with the control [ngfld-129]', async () => {
			const { control } = await setup();
			expect(screen.getByTestId('label')).toHaveAttribute('for', 'name-control');
			expect(control).toHaveAttribute('aria-labelledby', 'name-label');
		});

		it('should mirror the field status on the label [ngfld-130]', async () => {
			const { leave, setName } = await setup();
			const label = screen.getByTestId('label');
			expect(label).not.toHaveAttribute('data-invalid');

			await leave();
			expect(label).toHaveAttribute('data-invalid', '');

			await setName('Ada');
			expect(label).toHaveAttribute('data-valid', '');
			expect(label).not.toHaveAttribute('data-invalid');
		});

		it('should focus the control when the label is clicked [ngfld-131]', async () => {
			const { user, control } = await setup();
			expect(control).not.toHaveFocus();

			await user.click(screen.getByTestId('label'));
			expect(control).toHaveFocus();
		});
	});

	describe('BrnFieldDescription', () => {
		it('should describe the control [ngfld-132]', async () => {
			const { control } = await setup();
			expect(control.getAttribute('aria-describedby')?.split(' ')).toContain('name-description');
		});

		it('should mirror the field status on the description [ngfld-133]', async () => {
			const { leave, setName } = await setup();
			const description = screen.getByTestId('description');
			expect(description).not.toHaveAttribute('data-invalid');

			await leave();
			expect(description).toHaveAttribute('data-invalid', '');

			await setName('Ada');
			expect(description).toHaveAttribute('data-valid', '');
			expect(description).not.toHaveAttribute('data-invalid');
		});
	});

	describe('BrnFieldError', () => {
		it('should fail only for the validator kind that is erroring [ngfld-134]', async () => {
			const { leave } = await setup();
			expect(screen.getByTestId('error-required')).toHaveAttribute('hidden');
			expect(screen.getByTestId('error-minlength')).toHaveAttribute('hidden');

			await leave();
			expect(screen.getByTestId('error-required')).not.toHaveAttribute('hidden');
			expect(screen.getByTestId('error-required')).toHaveTextContent('Required');
			expect(screen.getByTestId('error-minlength')).toHaveAttribute('hidden');
		});

		it('should switch which error fails as the value changes [ngfld-135]', async () => {
			const { leave, setName, hides } = await setup();
			await leave();
			expect(screen.getByTestId('error-required')).not.toHaveAttribute('hidden');

			await setName('Ad');
			expect(screen.getByTestId('error-minlength')).not.toHaveAttribute('hidden');
			expect(screen.getByTestId('error-minlength')).toHaveTextContent('Too short');
			await hides('error-required');
		});

		it('should pass every error once the field is valid [ngfld-136]', async () => {
			const { leave, setName, hides, field } = await setup();
			await leave();
			expect(screen.getByTestId('error-required')).not.toHaveAttribute('hidden');

			await setName('Ada');
			expect(field).toHaveAttribute('data-valid', '');
			await hides('error-required');
			await hides('error-minlength');
		});

		it('should only describe the control while the error is failing [ngfld-137]', async () => {
			const { control, leave, setName } = await setup();
			const describedBy = () => control.getAttribute('aria-describedby')?.split(' ') ?? [];
			expect(describedBy()).toEqual(['name-description']);

			await leave();
			expect(describedBy()).toContain('name-required');
			expect(describedBy()).not.toContain('name-min');

			await setName('Ad');
			expect(describedBy()).not.toContain('name-required');
			expect(describedBy()).toContain('name-min');

			await setName('Ada');
			expect(describedBy()).toEqual(['name-description']);
		});

		it('should mirror the field status on the error [ngfld-138]', async () => {
			const { leave } = await setup();
			const error = screen.getByTestId('error-required');
			expect(error).not.toHaveAttribute('data-invalid');
			expect(error).not.toHaveAttribute('data-touched');

			await leave();
			expect(error).toHaveAttribute('data-invalid', '');
			expect(error).toHaveAttribute('data-touched', '');
			expect(error).not.toHaveAttribute('data-dirty');
		});
	});
});
