import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { BrnFieldImports, BrnForm } from '@spartan-ng/brain/field-next';
import { render, screen } from '@testing-library/angular';
import { userEvent } from 'vitest/browser';
import { at, datePickerImports, editFormat, field, parse } from './brn-date-picker-host.test';

const june = (day: number): Date => at(2024, 6, day);
const submitted = (): FormDataEntryValue[] => {
	const form = document.querySelector('form');
	if (form === null) throw new Error('no form');
	return new FormData(form).getAll('stay');
};

interface Stay {
	readonly start: Date | null | undefined;
	readonly end: Date | null | undefined;
}

async function required(initial: Stay | null) {
	const stay = new FormControl<Stay | null>(initial, Validators.required);
	const view = await render(
		`<form><div brnDatePicker mode="range" name="stay" [formControl]="stay" [editFormat]="editFormat" [parse]="parse">
			<input brnDatePickerInput aria-label="Dates" />
			<button brnDatePickerClear aria-label="Clear"></button>
			<button brnDatePickerTrigger data-testid="trigger"><brn-date-picker-value placeholder="Pick dates" /></button>
			<brn-date-picker-inputs /><brn-test-date-popup />
		</div></form>`,
		{ imports: [...datePickerImports, ReactiveFormsModule], componentProperties: { stay, editFormat, parse } },
	);
	await view.fixture.whenStable();
	return stay;
}
const typed = async (text: string): Promise<void> => {
	await userEvent.click(field());
	await userEvent.fill(field(), text);
	field().blur();
};

describe('a date picker of a range in a form control with Validators.required', () => {
	it('is invalid again after a clear', async () => {
		const stay = await required({ start: june(10), end: june(13) });
		expect(stay.valid).toBe(true);
		await userEvent.click(screen.getByRole('button', { name: 'Clear' }));
		await vi.waitFor(() => expect(stay.value).toBeNull());
		expect(stay.valid).toBe(false);
	});

	it('is invalid after a text that is no date, and after an emptied field', async () => {
		const stay = await required({ start: june(10), end: june(13) });
		await typed('nope');
		await vi.waitFor(() => expect(stay.value).toBeNull());
		expect(stay.valid).toBe(false);
		await typed('10/06/2024 - 13/06/2024');
		await vi.waitFor(() => expect(stay.valid).toBe(true));
		await typed('');
		await vi.waitFor(() => expect(stay.value).toBeNull());
		expect(stay.valid).toBe(false);
	});

	it('limit: is valid when the app writes a range with two empty ends, which Angular takes as filled', async () => {
		const stay = await required({ start: null, end: null });
		expect(screen.getByTestId('trigger')).toHaveTextContent('Pick dates');
		expect(stay.valid).toBe(true);
	});

	it('reads undefined ends of the form as empty', async () => {
		const stay = await required({ start: june(10), end: june(13) });
		stay.setValue({ start: undefined, end: undefined });
		await vi.waitFor(() => expect(submitted()).toEqual(['', '']));
		expect(screen.getByTestId('trigger')).toHaveTextContent('Pick dates');
	});

	it('is valid with only a start, which counts as filled', async () => {
		const stay = await required({ start: june(10), end: null });
		expect(stay.valid).toBe(true);
		expect(submitted()).toEqual(['2024-06-10', '']);
	});

	it('follows a written range, a reset and disabled', async () => {
		const stay = await required(null);
		stay.setValue({ start: june(10), end: june(13) });
		await vi.waitFor(() => expect(submitted()).toEqual(['2024-06-10', '2024-06-13']));
		stay.disable();
		await vi.waitFor(() => expect(submitted()).toEqual([]));
		stay.enable();
		stay.reset();
		await vi.waitFor(() => expect(screen.getByTestId('trigger')).toHaveTextContent('Pick dates'));
		expect(stay.value).toBeNull();
	});
});

describe('a date picker of a range in a brnForm', () => {
	it.each([
		['both ends', { start: june(10), end: june(13) }, ['2024-06-10', '2024-06-13']],
		['two empty texts for an empty range', null, ['', '']],
	])('gives the form %s', async (_name, stay, days) => {
		const sent = vi.fn();
		const view = await render(
			`<form brnForm (formSubmit)="sent($event.values)">
				<div brnField name="stay">
					<div brnDatePicker mode="range" [defaultValue]="stay"><brn-date-picker-inputs /></div>
				</div>
				<button>Save</button>
			</form>`,
			{ imports: [...datePickerImports, ...BrnFieldImports, BrnForm], componentProperties: { sent, stay } },
		);
		await view.fixture.whenStable();
		await userEvent.click(screen.getByRole('button', { name: 'Save' }));
		await vi.waitFor(() => expect(sent).toHaveBeenCalledExactlyOnceWith({ stay: days }));
	});
});
