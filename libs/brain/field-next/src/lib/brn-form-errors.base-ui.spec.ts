import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { BrnSwitchImports } from '@spartan-ng/brain/switch-next';
import { fireEvent, render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { BrnFieldImports, type BrnFormErrors } from '../index';

const imports = [...BrnFieldImports, ...BrnSwitchImports];

function formValue(event: Event, name: string): FormDataEntryValue | null {
	return new FormData(event.currentTarget as HTMLFormElement).get(name);
}

@Component({
	imports: [BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form brnForm [errors]="errors()" (formSubmit)="submitted()">
			<div brnField name="first">
				<input brnFieldControl data-testid="first" />
				<div brnFieldError data-testid="first-error"></div>
			</div>
			<div brnField name="second">
				<input brnFieldControl data-testid="second" />
				<div brnFieldError data-testid="second-error"></div>
			</div>
			<button type="submit">Submit</button>
		</form>
	`,
})
class AsyncErrorsHost {
	public readonly errors = signal<BrnFormErrors | null>(null);

	public submitted(): void {
		const nextErrors = Object.create(null) as Record<string, string>;
		nextErrors['first'] = 'First error';
		nextErrors['second'] = 'Second error';
		void Promise.resolve().then(() => {
			this.errors.set(nextErrors);
		});
	}
}

@Component({
	imports: [BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form brnForm [errors]="errors()" (submit)="submitted($event)">
			<div brnField name="name">
				<input brnFieldControl data-testid="name" />
				<div brnFieldError data-testid="name-error"></div>
			</div>
			<div brnField name="age">
				<input brnFieldControl data-testid="age" />
				<div brnFieldError data-testid="age-error"></div>
			</div>
			<button type="submit">Submit</button>
		</form>
	`,
})
class ServerErrorsHost {
	public readonly errors = signal<BrnFormErrors>({});

	public submitted(event: Event): void {
		event.preventDefault();
		const name = formValue(event, 'name');
		const age = formValue(event, 'age');
		this.errors.set({
			...(name === '' && { name: 'Name is required' }),
			...(age === '' && { age: 'Age is required' }),
		});
	}
}

@Component({
	imports: [BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form brnForm [errors]="errors()" (submit)="submitted($event)">
			<div brnField name="name" [validate]="validateSpy">
				<input brnFieldControl data-testid="name" />
				<div brnFieldError data-testid="name-error"></div>
			</div>
			<button type="submit">Submit</button>
		</form>
	`,
})
class FirstChangeHost {
	public readonly errors = signal<BrnFormErrors>({});
	public readonly validateSpy = vi.fn((value: unknown) => (value === 'abcd' ? 'field error' : null));

	public submitted(event: Event): void {
		event.preventDefault();
		this.errors.set(formValue(event, 'name') === 'abcde' ? { name: 'submit error' } : {});
	}
}

@Component({
	imports: [BrnFieldImports, BrnSwitchImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form brnForm [errors]="errors">
			<div brnField name="a">
				<brn-switch [checked]="a()" (checkedChange)="a.set($event)" />
				<div brnFieldError data-testid="a-error"></div>
			</div>
			<div brnField name="b">
				<brn-switch [checked]="b()" (checkedChange)="b.set($event)" />
				<div brnFieldError data-testid="b-error"></div>
			</div>
			<div brnField name="c">
				<brn-switch [checked]="c()" (checkedChange)="c.set($event)" />
				<div brnFieldError data-testid="c-error"></div>
			</div>
			<button type="button" (click)="a.set(true); b.set(true)">Change both</button>
		</form>
	`,
})
class MultiChangeHost {
	public readonly errors: BrnFormErrors = { a: 'A error', b: 'B error', c: 'C error' };
	public readonly a = signal(false);
	public readonly b = signal(false);
	public readonly c = signal(false);
}

describe('BrnForm, Base UI Form: prop: errors', () => {
	it('should mark <Field.Control> as invalid and populate <Field.Error> [frm-20]', async () => {
		await render(
			`<form brnForm [errors]="{ foo: 'bar' }">
				<div brnField name="foo">
					<input brnFieldControl />
					<div brnFieldError data-testid="error"></div>
				</div>
			</form>`,
			{ imports },
		);
		expect(screen.getByTestId('error')).not.toHaveAttribute('hidden');
		expect(screen.getByTestId('error')).toHaveTextContent('bar');
		expect(screen.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true');
	});

	it('should not mark <Field.Control> as invalid if no error is provided [frm-21]', async () => {
		await render(
			`<form brnForm>
				<div brnField name="foo">
					<input brnFieldControl />
					<div brnFieldError data-testid="error"></div>
				</div>
			</form>`,
			{ imports },
		);
		expect(screen.getByTestId('error')).toHaveAttribute('hidden');
		expect(screen.getByRole('textbox')).not.toHaveAttribute('aria-invalid');
	});

	it('focuses asynchronously replaced external errors and clears only the changed own property [frm-22]', async () => {
		const user = userEvent.setup();
		await render(AsyncErrorsHost);

		await user.click(screen.getByRole('button', { name: 'Submit' }));
		await waitFor(() => {
			expect(screen.getByTestId('first')).toHaveFocus();
		});
		expect(screen.getByTestId('first-error')).toHaveTextContent('First error');
		expect(screen.getByTestId('second-error')).toHaveTextContent('Second error');

		await user.type(screen.getByTestId('first'), 'a');

		expect(screen.getByTestId('first-error')).toHaveAttribute('hidden');
		expect(screen.getByTestId('second-error')).not.toHaveAttribute('hidden');
		expect(screen.getByTestId('second-error')).toHaveTextContent('Second error');
	});

	it('focuses the first invalid field only on submit [frm-23]', async () => {
		const user = userEvent.setup();
		const { fixture } = await render(ServerErrorsHost);
		const submit = screen.getByRole('button');
		const name = screen.getByTestId('name');
		const age = screen.getByTestId('age');

		await user.click(submit);

		expect(name).toHaveFocus();

		fireEvent.input(name, { target: { value: 'John' } });
		await fixture.whenStable();

		expect(age).not.toHaveFocus();

		await user.click(submit);

		expect(age).toHaveFocus();

		fireEvent.input(age, { target: { value: '42' } });
		await fixture.whenStable();

		await user.click(submit);

		expect(age).not.toHaveFocus();
	});

	it('does not swap focus immediately on change after two submissions [frm-24]', async () => {
		const user = userEvent.setup();
		const { fixture } = await render(ServerErrorsHost);
		const submit = screen.getByRole('button');
		const name = screen.getByTestId('name');
		const age = screen.getByTestId('age');

		await user.click(submit);

		expect(name).toHaveFocus();

		await user.click(submit);

		fireEvent.input(name, { target: { value: 'John' } });
		await fixture.whenStable();

		expect(age).not.toHaveFocus();
	});

	it('removes errors upon change [frm-25]', async () => {
		const { fixture } = await render(ServerErrorsHost);
		const name = screen.getByTestId('name');
		const age = screen.getByTestId('age');

		fireEvent.click(screen.getByText('Submit'));
		await fixture.whenStable();

		expect(screen.getByTestId('name-error')).not.toHaveAttribute('hidden');
		expect(screen.getByTestId('age-error')).not.toHaveAttribute('hidden');

		fireEvent.input(name, { target: { value: 'John' } });
		fireEvent.input(age, { target: { value: '42' } });
		await fixture.whenStable();
		expect(screen.getByTestId('name-error')).toHaveAttribute('hidden');
		expect(screen.getByTestId('age-error')).toHaveAttribute('hidden');
	});

	it('runs field validation on first change after Form error is set [frm-26]', async () => {
		const user = userEvent.setup();
		const { fixture } = await render(FirstChangeHost);
		const validateSpy = fixture.componentInstance.validateSpy;
		const input = screen.getByTestId('name');

		await user.click(input);
		await user.keyboard('abcde');
		await user.click(screen.getByRole('button', { name: 'Submit' }));
		expect(screen.getByTestId('name-error')).not.toHaveAttribute('hidden');
		expect(screen.getByTestId('name-error')).toHaveTextContent('submit error');

		validateSpy.mockClear();

		await user.click(input);
		await user.keyboard('{End}{Backspace}');
		expect(input).toHaveValue('abcd');
		expect(validateSpy.mock.calls.length).toBe(1);
		expect(screen.getByTestId('name-error')).not.toHaveAttribute('hidden');
		expect(screen.getByTestId('name-error')).toHaveTextContent('field error');
	});

	it('runs field validation on change when invalid prop is true and validationMode is onChange [frm-27]', async () => {
		const user = userEvent.setup();
		const validateSpy = vi.fn(() => 'field error');
		await render(
			`<form brnForm [errors]="{ name: 'server error' }">
				<div brnField name="name" invalid [validate]="validateSpy" validationMode="onChange">
					<input brnFieldControl data-testid="name" />
					<div brnFieldError data-testid="name-error"></div>
				</div>
			</form>`,
			{ imports, componentProperties: { validateSpy } },
		);
		const input = screen.getByTestId('name');
		expect(screen.getByTestId('name-error')).toHaveTextContent('server error');

		await user.click(input);
		await user.keyboard('a');

		expect(validateSpy.mock.calls.length).toBe(1);
		expect(screen.getByTestId('name-error')).toHaveTextContent('field error');
		expect(input).toHaveAttribute('aria-invalid', 'true');
	});

	it('does not run field validation on change for onBlur mode when invalid prop is true [frm-28]', async () => {
		const user = userEvent.setup();
		const validateSpy = vi.fn(() => 'field error');
		await render(
			`<form brnForm [errors]="{ name: 'server error' }">
				<div brnField name="name" invalid [validate]="validateSpy" validationMode="onBlur">
					<input brnFieldControl data-testid="name" />
					<div brnFieldError data-testid="name-error"></div>
				</div>
			</form>`,
			{ imports, componentProperties: { validateSpy } },
		);
		const input = screen.getByTestId('name');
		expect(screen.getByTestId('name-error')).toHaveTextContent('server error');

		await user.click(input);
		await user.keyboard('a');
		expect(validateSpy.mock.calls.length).toBe(0);
		expect(screen.getByTestId('name-error')).toHaveAttribute('hidden');

		await user.tab();
		expect(validateSpy.mock.calls.length).toBe(1);
		expect(screen.getByTestId('name-error')).not.toHaveAttribute('hidden');
		expect(screen.getByTestId('name-error')).toHaveTextContent('field error');
	});

	it('removes errors for every field that changes within a single commit [frm-29]', async () => {
		const { fixture } = await render(MultiChangeHost);

		expect(screen.getByTestId('a-error')).not.toHaveAttribute('hidden');
		expect(screen.getByTestId('b-error')).not.toHaveAttribute('hidden');
		expect(screen.getByTestId('c-error')).not.toHaveAttribute('hidden');

		fireEvent.click(screen.getByText('Change both'));
		await fixture.whenStable();

		expect(screen.getByTestId('a-error')).toHaveAttribute('hidden');
		expect(screen.getByTestId('b-error')).toHaveAttribute('hidden');
		expect(screen.getByTestId('c-error')).not.toHaveAttribute('hidden');
	});
});
