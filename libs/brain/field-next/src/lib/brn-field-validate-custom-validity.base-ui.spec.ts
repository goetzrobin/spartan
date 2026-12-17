import { BrnRadioGroupImports } from '@spartan-ng/brain/radio-group-next';
import { fireEvent, render, screen } from '@testing-library/angular';
import { BrnFieldImports, type BrnFieldValidityData } from '../index';

const imports = [...BrnFieldImports, ...BrnRadioGroupImports];

function change(control: HTMLElement, value: string): void {
	fireEvent.input(control, { target: { value } });
}

function validitySpy() {
	return vi.fn((_data: BrnFieldValidityData): string => '');
}

function lastData(spy: ReturnType<typeof validitySpy>): BrnFieldValidityData | undefined {
	return spy.mock.lastCall?.[0];
}

const ON_CHANGE_BAD = `
	<div brnField validationMode="onChange" [validate]="validate">
		<input brnFieldControl data-testid="control" />
		<div brnFieldError data-testid="error"></div>
	</div>
`;

describe('BrnField, Base UI FieldRoot: custom validity ownership', () => {
	it('keeps a message set outside the field when submitting [fld-146]', async () => {
		const onFormSubmit = vi.fn();
		await render(
			`<form brnForm (formSubmit)="onFormSubmit($event)">
				<div brnField name="external">
					<input brnFieldControl data-testid="control" />
					<div brnFieldError data-testid="error"></div>
				</div>
				<button type="submit">submit</button>
			</form>`,
			{ imports, componentProperties: { onFormSubmit } },
		);
		const control = screen.getByTestId<HTMLInputElement>('control');
		control.setCustomValidity('external error');

		fireEvent.click(screen.getByText('submit'));

		expect(onFormSubmit).not.toHaveBeenCalled();
		expect(control.validationMessage).toBe('external error');
		expect(screen.getByTestId('error')).not.toHaveAttribute('hidden');
		expect(screen.getByTestId('error')).toHaveTextContent('external error');
	});

	it('keeps a message set outside the field when validating on change [fld-147]', async () => {
		await render(
			`<div brnField validationMode="onChange">
				<input brnFieldControl data-testid="control" />
				<div brnFieldError data-testid="error"></div>
			</div>`,
			{ imports },
		);
		const control = screen.getByTestId<HTMLInputElement>('control');
		control.setCustomValidity('external error');

		change(control, 'abc');

		expect(control.validationMessage).toBe('external error');
		expect(control).toHaveAttribute('data-invalid', '');
		expect(screen.getByTestId('error')).not.toHaveAttribute('hidden');
		expect(screen.getByTestId('error')).toHaveTextContent('external error');
	});

	it('keeps a message set outside the field when revalidating on change [fld-148]', async () => {
		await render(
			`<div brnField validationMode="onBlur">
				<input brnFieldControl data-testid="control" required />
				<div brnFieldError data-testid="error"></div>
			</div>`,
			{ imports },
		);
		const control = screen.getByTestId<HTMLInputElement>('control');

		fireEvent.focus(control);
		change(control, 'a');
		change(control, '');
		fireEvent.blur(control);
		expect(control).toHaveAttribute('data-invalid', '');

		control.setCustomValidity('external error');
		change(control, 'abc');

		expect(control.validationMessage).toBe('external error');
		expect(control).toHaveAttribute('data-invalid', '');
		expect(screen.getByTestId('error')).not.toHaveAttribute('hidden');
		expect(screen.getByTestId('error')).toHaveTextContent('external error');
	});

	it('keeps other native errors deferred while a message set outside the field survives [fld-149]', async () => {
		const handleValidity = validitySpy();
		await render(
			`<div brnField name="field" validationMode="onBlur">
				<input brnFieldControl type="email" required />
				<div brnFieldError match="typeMismatch" data-testid="type-mismatch">invalid email</div>
				<ng-template brnFieldValidity let-validity>{{ handleValidity(validity) }}</ng-template>
			</div>`,
			{ imports, componentProperties: { handleValidity } },
		);
		const control = screen.getByRole<HTMLInputElement>('textbox');

		fireEvent.focus(control);
		change(control, 'a');
		change(control, '');
		fireEvent.blur(control);
		expect(control).toHaveAttribute('data-invalid', '');

		control.setCustomValidity('external error');
		change(control, 'abc');

		expect(screen.getByTestId('type-mismatch')).toHaveAttribute('hidden');
		expect(lastData(handleValidity)?.validity.typeMismatch).toBe(false);
		expect(lastData(handleValidity)?.validity.customError).toBe(true);
		expect(lastData(handleValidity)?.validity.valid).toBe(false);
		expect(lastData(handleValidity)?.errors).toEqual(['external error']);
	});

	it('clears the message it set itself [fld-150]', async () => {
		const validate = (value: unknown) => (value === 'bad' ? 'custom error\r\nmore' : null);
		await render(ON_CHANGE_BAD, { imports, componentProperties: { validate } });
		const control = screen.getByTestId<HTMLInputElement>('control');

		change(control, 'bad');
		expect(control.validationMessage).toBe('custom error\nmore');

		change(control, 'good');
		expect(control.validationMessage).toBe('');
		expect(screen.getByTestId('error')).toHaveAttribute('hidden');
	});

	it('restores a message its own one displaced [fld-151]', async () => {
		const validate = (value: unknown) => (value === 'bad' ? 'custom error' : null);
		await render(ON_CHANGE_BAD, { imports, componentProperties: { validate } });
		const control = screen.getByTestId<HTMLInputElement>('control');
		control.setCustomValidity('external error');

		change(control, 'bad');
		expect(control.validationMessage).toBe('custom error');

		change(control, 'good');
		expect(control.validationMessage).toBe('external error');
		expect(screen.getByTestId('error')).not.toHaveAttribute('hidden');
		expect(screen.getByTestId('error')).toHaveTextContent('external error');
	});

	it('does not restore a message that was withdrawn while its own one was installed [fld-152]', async () => {
		const validate = (value: unknown) => (value === 'bad' ? 'custom error' : null);
		await render(ON_CHANGE_BAD, { imports, componentProperties: { validate } });
		const control = screen.getByTestId<HTMLInputElement>('control');
		control.setCustomValidity('external error');

		change(control, 'bad');
		expect(control.validationMessage).toBe('custom error');

		control.setCustomValidity('');
		change(control, 'good');

		expect(control.validationMessage).toBe('');
		expect(screen.getByTestId('error')).toHaveAttribute('hidden');
	});

	it('clears its own message on an input that became disabled [fld-153]', async () => {
		const outcome = { failing: true };
		const validate = () => (outcome.failing ? 'custom error' : null);
		const view = await render(
			`<div brnField [validate]="validate" #field="brnField">
				<input brnFieldControl data-testid="control" [disabled]="disabled" />
			</div>
			<button type="button" (click)="field.validateNow()">validate</button>`,
			{ imports, componentProperties: { validate, disabled: false } },
		);
		const control = screen.getByTestId<HTMLInputElement>('control');

		fireEvent.click(screen.getByText('validate'));
		expect(control.validationMessage).toBe('custom error');

		await view.rerender({ componentProperties: { disabled: true }, partialUpdate: true });
		expect(control).toBeDisabled();
		outcome.failing = false;
		fireEvent.click(screen.getByText('validate'));
		await view.rerender({ componentProperties: { disabled: false }, partialUpdate: true });
		expect(control).not.toBeDisabled();

		expect(control.validationMessage).toBe('');
	});

	it('does not adopt a native message as the message it displaced [fld-154]', async () => {
		const validate = (value: unknown) => (value === 'bad' ? 'custom error' : null);
		await render(
			`<div brnField validationMode="onChange" [validate]="validate">
				<input brnFieldControl data-testid="control" type="email" />
			</div>`,
			{ imports, componentProperties: { validate } },
		);
		const control = screen.getByTestId<HTMLInputElement>('control');

		change(control, 'bad');
		expect(control.validationMessage).toBe('custom error');

		change(control, 'a@b.co');
		expect(control.validity.customError).toBe(false);
		expect(control.validationMessage).toBe('');
	});

	it('keeps a message set outside the field on another input of the same field [fld-155]', async () => {
		const handleValidity = validitySpy();
		const validate = (value: unknown) => (value === 'cats' ? 'custom error' : null);
		const { container } = await render(
			`<div brnField validationMode="onBlur" [validate]="validate" #field="brnField">
				<div brnRadioGroup defaultValue="cats">
					<brn-radio value="cats" />
					<brn-radio value="dogs" />
				</div>
				<ng-template brnFieldValidity let-validity>{{ handleValidity(validity) }}</ng-template>
			</div>
			<button type="button" (click)="field.validateNow()">validate</button>`,
			{ imports, componentProperties: { handleValidity, validate } },
		);
		const inputs = Array.from(container.querySelectorAll<HTMLInputElement>('input[type="radio"]'));
		expect(inputs.length).toBe(2);
		const cats = inputs[0] as HTMLInputElement;
		const dogs = inputs[1] as HTMLInputElement;

		fireEvent.click(screen.getByText('validate'));
		expect(cats.validationMessage).toBe('custom error');

		dogs.setCustomValidity('external error');
		fireEvent.click(screen.getAllByRole('radio')[1] as HTMLElement);

		expect(cats.validationMessage).toBe('');
		expect(dogs.validationMessage).toBe('external error');
		expect(lastData(handleValidity)?.validity.customError).toBe(true);
		expect(lastData(handleValidity)?.errors).toEqual(['external error']);
	});

	it('ignores a message set outside the field on a control barred from validation [fld-156]', async () => {
		const onFormSubmit = vi.fn();
		await render(
			`<form brnForm (formSubmit)="onFormSubmit($event)">
				<div brnField name="field" validationMode="onChange">
					<input brnFieldControl data-testid="control" readonly />
					<div brnFieldError data-testid="error"></div>
				</div>
				<button type="submit">submit</button>
			</form>`,
			{ imports, componentProperties: { onFormSubmit } },
		);
		const control = screen.getByTestId<HTMLInputElement>('control');
		expect(control.willValidate).toBe(false);
		control.setCustomValidity('external error');

		change(control, 'abc');

		expect(control).not.toHaveAttribute('data-invalid');
		expect(screen.getByTestId('error')).toHaveAttribute('hidden');

		fireEvent.click(screen.getByText('submit'));

		expect(onFormSubmit).toHaveBeenCalledTimes(1);
	});

	it('does not write its own message to a barred control [fld-157]', async () => {
		const validate = () => 'custom error';
		const view = await render(
			`<div brnField validationMode="onChange" [validate]="validate">
				<input brnFieldControl data-testid="control" [readOnly]="readOnly" />
				<div brnFieldError data-testid="error"></div>
			</div>`,
			{ imports, componentProperties: { validate, readOnly: true } },
		);
		const control = screen.getByTestId<HTMLInputElement>('control');
		expect(control.willValidate).toBe(false);
		control.setCustomValidity('external error');

		change(control, 'abc');

		expect(screen.getByTestId('error')).not.toHaveAttribute('hidden');
		expect(screen.getByTestId('error')).toHaveTextContent('custom error');

		await view.rerender({ componentProperties: { readOnly: false }, partialUpdate: true });
		expect(control.willValidate).toBe(true);

		expect(control.validationMessage).toBe('external error');
	});
});
