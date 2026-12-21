import { BrnField, BrnFieldError, BrnForm, type BrnFieldValidateFn } from '@spartan-ng/brain/field-next';
import { render, screen, waitFor } from '@testing-library/angular';
import { describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnAutocompleteImports } from '../index';

const imports = [...BrnAutocompleteImports, BrnForm, BrnField, BrnFieldError];

const POPUP = `
	<div brnAutocompletePopup *brnAutocompletePortal>
		<div brnAutocompleteList>
			<div brnAutocompleteItem value="one">Option 1</div>
			<div brnAutocompleteItem value="two">Option 2</div>
		</div>
	</div>
`;

const errorWhen =
	(invalid: string): BrnFieldValidateFn =>
	(value) =>
		value === invalid ? 'error' : null;

function input(): HTMLInputElement {
	const element = screen.getByTestId('input');
	if (!(element instanceof HTMLInputElement)) throw new Error('data-testid="input" is not an input');
	return element;
}

describe('BrnAutocomplete validated by its field', () => {
	it('clears external errors on change [ac-82]', async () => {
		await render(
			`<form brnForm [errors]="errors">
				<div brnField name="autocomplete">
					<div brnAutocomplete>
						<input brnAutocompleteInput data-testid="input" />
						${POPUP}
					</div>
					<div brnFieldError data-testid="error"></div>
				</div>
			</form>`,
			{ imports, componentProperties: { errors: { autocomplete: 'test' } } },
		);

		expect(screen.getByTestId('error')).not.toHaveAttribute('hidden');
		expect(screen.getByTestId('error')).toHaveTextContent('test');
		expect(input()).toHaveAttribute('aria-invalid', 'true');

		await userEvent.type(input(), 'test input');

		await waitFor(() => expect(screen.getByTestId('error')).toHaveAttribute('hidden'));
		expect(input()).not.toHaveAttribute('aria-invalid');
	});

	it('prop: validate [ac-98]', async () => {
		await render(
			`<div brnField validationMode="onBlur" [validate]="validate">
				<div brnAutocomplete><input brnAutocompleteInput data-testid="input" /></div>
			</div>
			<button data-testid="outside">outside</button>`,
			{ imports, componentProperties: { validate: () => 'error' } },
		);

		expect(input()).not.toHaveAttribute('aria-invalid');

		await userEvent.click(input());
		await userEvent.click(screen.getByTestId('outside'));

		await waitFor(() => expect(input()).toHaveAttribute('aria-invalid', 'true'));
	});

	it('prop: validationMode=onSubmit [ac-99]', async () => {
		await render(
			`<form brnForm>
				<div brnField [validate]="validate">
					<div brnAutocomplete required>
						<input brnAutocompleteInput data-testid="input" />
						${POPUP}
					</div>
				</div>
				<button type="submit">submit</button>
			</form>`,
			{ imports, componentProperties: { validate: errorWhen('one') } },
		);

		expect(input()).not.toHaveAttribute('aria-invalid');

		await userEvent.click(screen.getByText('submit'));
		await waitFor(() => expect(input()).toHaveAttribute('aria-invalid', 'true'));

		await userEvent.type(input(), 'two');
		await waitFor(() => expect(input()).not.toHaveAttribute('aria-invalid'));

		await userEvent.clear(input());
		await userEvent.type(input(), 'one');
		await waitFor(() => expect(input()).toHaveAttribute('aria-invalid', 'true'));

		await userEvent.clear(input());
		await userEvent.type(input(), 'three');
		await waitFor(() => expect(input()).not.toHaveAttribute('aria-invalid'));
	});

	it('prop: validationMode=onChange [ac-100]', async () => {
		await render(
			`<div brnField validationMode="onChange" [validate]="validate">
				<div brnAutocomplete>
					<input brnAutocompleteInput data-testid="input" />
					${POPUP}
				</div>
			</div>`,
			{ imports, componentProperties: { validate: errorWhen('invalid') } },
		);

		expect(input()).not.toHaveAttribute('aria-invalid');

		await userEvent.type(input(), 'invalid');

		await waitFor(() => expect(input()).toHaveAttribute('aria-invalid', 'true'));
	});

	it('prop: validationMode=onBlur [ac-101]', async () => {
		await render(
			`<div brnField validationMode="onBlur" [validate]="validate">
				<div brnAutocomplete>
					<input brnAutocompleteInput data-testid="input" />
					${POPUP}
				</div>
				<div brnFieldError data-testid="error"></div>
			</div>
			<button data-testid="outside">outside</button>`,
			{ imports, componentProperties: { validate: errorWhen('invalid') } },
		);

		expect(input()).not.toHaveAttribute('aria-invalid');

		await userEvent.type(input(), 'invalid');
		await userEvent.click(screen.getByTestId('outside'));

		await waitFor(() => expect(input()).toHaveAttribute('aria-invalid', 'true'));
		expect(screen.getByTestId('error')).toHaveTextContent('error');
	});
});
