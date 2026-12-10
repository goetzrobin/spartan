import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { BrnField, BrnFieldImports } from '../index';

function group(): FormGroup<{ email: FormControl<string | null> }> {
	return new FormGroup({ email: new FormControl('', { validators: Validators.required }) });
}

@Component({
	imports: [BrnFieldImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form [formGroup]="group()">
			<div brnField>
				<input brnFieldControl formControlName="email" />
			</div>
		</form>
	`,
})
class SwappedGroupHost {
	public readonly group = signal(group());
}

@Component({
	imports: [ReactiveFormsModule, BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField>
			<input brnFieldControl [formControl]="control()" />
		</div>
	`,
})
class FormsFirstHost {
	public readonly control = signal(new FormControl('', { validators: Validators.required }));
}

@Component({
	imports: [BrnFieldImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form [formGroup]="group">
			<div brnField validationMode="onBlur" data-testid="field">
				<input brnFieldControl formControlName="email" />
				@if (second()) {
					<input brnFieldControl data-testid="second" />
				}
			</div>
		</form>
	`,
})
class SecondControlHost {
	public readonly group = group();
	public readonly second = signal(false);
}

type View<Host> = Awaited<ReturnType<typeof render<Host>>>;

async function revealed<Host>(view: View<Host>): Promise<HTMLElement> {
	view.fixture.debugElement
		.query((node) => node.providerTokens.includes(BrnField))
		.injector.get(BrnField)
		.validateNow();
	await view.fixture.whenStable();
	const input = screen.getAllByRole('textbox')[0];
	expect(input).toHaveAttribute('aria-invalid', 'true');
	return input;
}

describe('a field bound through formControlName whose [formGroup] is swapped', () => {
	it('hides its errors when the new group is reset', async () => {
		const view = await render(SwappedGroupHost);
		const input = await revealed(view);
		const next = group();
		view.fixture.componentInstance.group.set(next);
		await view.fixture.whenStable();

		next.reset();
		await view.fixture.whenStable();
		expect(input).not.toHaveAttribute('aria-invalid');
	});

	it('follows the value typed into the new control', async () => {
		const user = userEvent.setup();
		const view = await render(SwappedGroupHost);
		const input = await revealed(view);
		const next = group();
		view.fixture.componentInstance.group.set(next);
		await view.fixture.whenStable();

		await user.type(input, 'a');
		await view.fixture.whenStable();
		expect(next.controls.email.value).toBe('a');
		expect(input).not.toHaveAttribute('aria-invalid');
	});
});

describe('a [formControl] field whose forms module comes before the field imports', () => {
	it('hides its errors when the control it was swapped to is reset', async () => {
		const view = await render(FormsFirstHost);
		const input = await revealed(view);
		const next = new FormControl('', { validators: Validators.required });
		view.fixture.componentInstance.control.set(next);
		await view.fixture.whenStable();

		next.reset();
		await view.fixture.whenStable();
		expect(input).not.toHaveAttribute('aria-invalid');
	});
});

describe('a forms binding left alive after a second control came and went', () => {
	it('follows its control again', async () => {
		const view = await render(SecondControlHost);
		const host = view.fixture.componentInstance;
		host.second.set(true);
		await view.fixture.whenStable();
		host.second.set(false);
		await view.fixture.whenStable();

		host.group.controls.email.markAsTouched();
		await view.fixture.whenStable();
		expect(screen.getByTestId('field')).toHaveAttribute('data-invalid');
	});
});
