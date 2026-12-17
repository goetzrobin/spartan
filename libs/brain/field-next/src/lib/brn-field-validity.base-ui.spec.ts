import { fireEvent, render, screen } from '@testing-library/angular';
import { userEvent as browserUser } from 'vitest/browser';
import { BrnFieldImports, type BrnFieldValidityData } from '../index';

const imports = [...BrnFieldImports];
const VALIDITY = `<ng-template brnFieldValidity let-validity>{{ handleValidity(validity) }}</ng-template>`;

function change(control: HTMLElement, value: string): void {
	fireEvent.input(control, { target: { value } });
}

function validitySpy() {
	return vi.fn((_data: BrnFieldValidityData): string => '');
}

function last(spy: ReturnType<typeof validitySpy>): BrnFieldValidityData | undefined {
	return spy.mock.lastCall?.[0];
}

describe('BrnFieldValidity, Base UI FieldValidity', () => {
	it.each([{ validationMode: 'onBlur' as const }, { validationMode: 'onSubmit' as const }])(
		'surfaces valueMissing immediately after a stale custom error in $validationMode mode [fld-180]',
		async ({ validationMode }) => {
			const handleValidity = validitySpy();
			const validate = vi.fn(() => 'custom error');
			await render(
				`<form brnForm>
					<div brnField [validationMode]="validationMode" [validate]="validate">
						<input brnFieldControl required />
						<div brnFieldError match="valueMissing">Required</div>
						${VALIDITY}
					</div>
					<button type="submit">submit</button>
				</form>`,
				{ imports, componentProperties: { handleValidity, validate, validationMode } },
			);
			const input = screen.getByRole<HTMLInputElement>('textbox');
			const establishInvalidState = () => {
				if (validationMode === 'onBlur') fireEvent.blur(input);
				else fireEvent.click(screen.getByText('submit'));
			};

			fireEvent.focus(input);
			change(input, 'invalid');
			establishInvalidState();

			expect(last(handleValidity)?.value).toBe('invalid');
			expect(last(handleValidity)?.validity.customError).toBe(true);
			expect(last(handleValidity)?.validity.valueMissing).toBe(false);
			expect(validate).toHaveBeenCalledTimes(1);

			fireEvent.focus(input);
			change(input, '');

			expect(last(handleValidity)?.value).toBe('');
			expect(last(handleValidity)?.validity.customError).toBe(validationMode === 'onSubmit');
			expect(last(handleValidity)?.validity.valueMissing).toBe(true);
			expect(screen.getByText('Required')).toBeVisible();
			expect(validate).toHaveBeenCalledTimes(validationMode === 'onBlur' ? 1 : 2);

			establishInvalidState();

			expect(last(handleValidity)?.value).toBe('');
			expect(last(handleValidity)?.validity.customError).toBe(validationMode === 'onSubmit');
			expect(last(handleValidity)?.validity.valueMissing).toBe(true);
			expect(screen.getByText('Required')).toBeVisible();
		},
	);

	it('defers badInput during required change revalidation [fld-181]', async () => {
		const handleValidity = validitySpy();
		const validate = () => 'custom error';
		const { fixture } = await render(
			`<div brnField validationMode="onBlur" [validate]="validate">
				<input brnFieldControl type="number" required />
				<div brnFieldError match="valueMissing" data-testid="required">Required</div>
				<div brnFieldError match="badInput" data-testid="bad-input">Invalid number</div>
				${VALIDITY}
			</div>`,
			{ imports, componentProperties: { handleValidity, validate } },
		);
		const input = screen.getByRole<HTMLInputElement>('spinbutton');

		await browserUser.type(input, '1[Tab]');
		await fixture.whenStable();

		expect(last(handleValidity)?.value).toBe('1');
		expect(last(handleValidity)?.validity.customError).toBe(true);

		await browserUser.type(input, '{Control>}a{/Control}e');
		await fixture.whenStable();

		expect(input.validity.valueMissing).toBe(true);
		expect(input.validity.badInput).toBe(true);
		expect(last(handleValidity)?.value).toBe('1');
		expect(last(handleValidity)?.validity.valueMissing).toBe(false);
		expect(last(handleValidity)?.validity.badInput).toBe(false);
		expect(screen.getByTestId('required')).toHaveAttribute('hidden');
		expect(screen.queryByText('Required')).toBeNull();
		expect(screen.getByTestId('bad-input')).toHaveAttribute('hidden');
		expect(screen.queryByText('Invalid number')).toBeNull();
	});

	describe('validationMode=onSubmit', () => {
		it('should pass validity data [fld-182]', async () => {
			const handleValidity = validitySpy();
			await render(
				`<form brnForm>
					<div brnField>
						<input brnFieldControl required />
						${VALIDITY}
					</div>
					<button type="submit">submit</button>
				</form>`,
				{ imports, componentProperties: { handleValidity } },
			);
			const input = screen.getByRole<HTMLInputElement>('textbox');

			expect(last(handleValidity)?.validity.valid).toBe(null);

			fireEvent.click(screen.getByText('submit'));

			expect(last(handleValidity)?.validity.valid).toBe(false);
			expect(last(handleValidity)?.validity.valueMissing).toBe(true);

			fireEvent.focus(input);
			change(input, 'test');

			expect(last(handleValidity)?.value).toBe('test');
			expect(last(handleValidity)?.validity.valid).toBe(true);
			expect(last(handleValidity)?.validity.valueMissing).toBe(false);
		});
	});

	describe('validationMode=onBlur', () => {
		it('should pass validity data [fld-183]', async () => {
			const handleValidity = validitySpy();
			await render(
				`<div brnField validationMode="onBlur">
					<input brnFieldControl required />
					${VALIDITY}
				</div>`,
				{ imports, componentProperties: { handleValidity } },
			);
			const input = screen.getByRole<HTMLInputElement>('textbox');

			expect(last(handleValidity)?.validity.valid).toBe(null);

			fireEvent.focus(input);
			change(input, 'test');
			fireEvent.blur(input);

			expect(last(handleValidity)?.value).toBe('test');
			expect(last(handleValidity)?.validity.valid).toBe(true);
			expect(last(handleValidity)?.validity.valueMissing).toBe(false);
		});

		it('should correctly pass errors when validate function returns a string [fld-184]', async () => {
			const handleValidity = validitySpy();
			const validate = () => 'error';
			await render(
				`<div brnField validationMode="onBlur" [validate]="validate">
					<input brnFieldControl />
					${VALIDITY}
				</div>`,
				{ imports, componentProperties: { handleValidity, validate } },
			);
			const input = screen.getByRole<HTMLInputElement>('textbox');

			fireEvent.focus(input);
			fireEvent.blur(input);

			expect(last(handleValidity)?.error).toBe('error');
			expect(last(handleValidity)?.errors).toEqual(['error']);
		});

		it('should correctly pass errors when validate function returns an array of strings [fld-185]', async () => {
			const handleValidity = validitySpy();
			const validate = () => ['1', '2'];
			await render(
				`<div brnField validationMode="onBlur" [validate]="validate">
					<input brnFieldControl />
					${VALIDITY}
				</div>`,
				{ imports, componentProperties: { handleValidity, validate } },
			);
			const input = screen.getByRole<HTMLInputElement>('textbox');

			fireEvent.focus(input);
			fireEvent.blur(input);

			expect(last(handleValidity)?.error).toBe('1');
			expect(last(handleValidity)?.errors).toEqual(['1', '2']);
		});
	});
});
