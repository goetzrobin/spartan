import { screen } from '@testing-library/angular';
import { userEvent } from 'vitest/browser';
import { field, inputGroup, popup, shown, trigger } from './hlm-date-picker-host.test';

const shownDates = (): HTMLElement => screen.getByTestId('trigger');
const isSet = async (): Promise<void> => {
	await vi.waitFor(() => expect(shownDates()).not.toHaveAttribute('data-placeholder'));
};
const isEmpty = async (): Promise<void> => {
	await vi.waitFor(() => expect(shownDates()).toHaveAttribute('data-placeholder'));
};
const type = async (text: string): Promise<void> => {
	await userEvent.click(field());
	await userEvent.keyboard(text);
};
const dayNamed = (day: string): HTMLElement => {
	const found = Array.from(
		document.querySelectorAll<HTMLElement>('hlm-calendar [data-brn-calendar-day]:not([data-outside])'),
	).find((button) => button.textContent?.trim() === day);
	if (found === undefined) throw new Error(`the ${day}th is not shown`);
	return found;
};

describe('date picker: multi - trigger', () => {
	it('opens the calendar and selects a date [old-dp-22]', async () => {
		await shown(`<hlm-date-picker mode="multiple">${trigger()}${popup()}</hlm-date-picker>`);
		await isEmpty();
		await userEvent.click(shownDates());
		await screen.findByTestId('calendar');
		await userEvent.click(dayNamed('15'));
		await isSet();
		expect(shownDates()).toHaveTextContent(/^\w{3} \w{3} 15 \d{4}$/);
		await userEvent.click(dayNamed('17'));
		await vi.waitFor(() => expect(shownDates()).toHaveTextContent(/ 15 \d{4}, \w{3} \w{3} 17 \d{4}$/));
	});
});

describe('date picker: multi - input', () => {
	const withInput = () =>
		shown(`<hlm-date-picker mode="multiple" [editFormat]="editFormat" [parse]="parse">
			${inputGroup()}${trigger('id="date-trigger"')}${popup()}
		</hlm-date-picker>`);

	it('renders the input [old-dp-38]', async () => {
		await withInput();
		expect(field()).toBeInTheDocument();
		await isEmpty();
	});

	it('keeps the caret position while editing in the middle [old-dp-23]', async () => {
		await withInput();
		await type('15/06/2024');
		field().setSelectionRange(0, 0);
		await userEvent.keyboard('9');
		await vi.waitFor(() => expect(field()).toHaveValue('915/06/2024'));
		await new Promise((resolve) => setTimeout(resolve, 50));
		expect(field().selectionStart).toBe(1);
	});

	it('commits typed dates on blur and shows the display format [old-dp-24]', async () => {
		await withInput();
		await type('15/06/2024');
		field().blur();
		await vi.waitFor(() => expect(field()).toHaveValue('Sat Jun 15 2024'));
		await isSet();
		await type('{Control>}a{/Control}15/06/2024, 17/06/2024');
		field().blur();
		await vi.waitFor(() => expect(field()).toHaveValue('Sat Jun 15 2024, Mon Jun 17 2024'));
	});

	it('keeps the value when blurring after Enter (regression) [old-dp-25]', async () => {
		await withInput();
		await type('15/06/2024{Enter}');
		await vi.waitFor(() => expect(field()).toHaveValue('15/06/2024'));
		field().blur();
		await vi.waitFor(() => expect(field()).toHaveValue('Sat Jun 15 2024'));
		await isSet();
	});

	it('keeps invalid text but leaves the model empty [old-dp-26]', async () => {
		await withInput();
		await type('not a date');
		field().blur();
		await new Promise((resolve) => setTimeout(resolve, 50));
		expect(field()).toHaveValue('not a date');
		await isEmpty();
	});
});
