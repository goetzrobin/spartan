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

describe('date picker: range - trigger', () => {
	it('opens the calendar and selects a range [old-dp-27]', async () => {
		await shown(`<hlm-date-picker mode="range">${trigger()}${popup()}</hlm-date-picker>`);
		await isEmpty();
		await userEvent.click(shownDates());
		await screen.findByTestId('calendar');
		await userEvent.click(dayNamed('15'));
		await userEvent.click(dayNamed('20'));
		await isSet();
		await vi.waitFor(() => expect(shownDates()).toHaveTextContent(/ 15 \d{4} - \w{3} \w{3} 20 \d{4}$/));
	});
});

describe('date picker: range - input', () => {
	const withInput = () =>
		shown(`<hlm-date-picker mode="range" displaySeparator=" to " [editFormat]="editFormat" [parse]="parse">
			${inputGroup()}${trigger('id="date-trigger"')}${popup()}
		</hlm-date-picker>`);

	it('renders the input [old-dp-39]', async () => {
		await withInput();
		expect(field()).toBeInTheDocument();
		await isEmpty();
	});

	it('keeps the caret position while editing in the middle [old-dp-28]', async () => {
		await withInput();
		await type('15/06/2024 - 20/06/2024');
		field().setSelectionRange(0, 0);
		await userEvent.keyboard('9');
		await vi.waitFor(() => expect(field()).toHaveValue('915/06/2024 - 20/06/2024'));
		await new Promise((resolve) => setTimeout(resolve, 50));
		expect(field().selectionStart).toBe(1);
	});

	it('commits a typed range on blur and shows the display format [old-dp-29]', async () => {
		await withInput();
		await type('15/06/2024 - 20/06/2024');
		field().blur();
		await vi.waitFor(() => expect(field()).toHaveValue('Sat Jun 15 2024 to Thu Jun 20 2024'));
		await isSet();
	});

	it('keeps the value when blurring after Enter (regression) [old-dp-30]', async () => {
		await withInput();
		await type('15/06/2024 - 20/06/2024{Enter}');
		await vi.waitFor(() => expect(field()).toHaveValue('15/06/2024 - 20/06/2024'));
		field().blur();
		await vi.waitFor(() => expect(field()).toHaveValue('Sat Jun 15 2024 to Thu Jun 20 2024'));
		await isSet();
	});

	it('keeps invalid text but leaves the model empty [old-dp-31]', async () => {
		await withInput();
		await type('not a range');
		field().blur();
		await new Promise((resolve) => setTimeout(resolve, 50));
		expect(field()).toHaveValue('not a range');
		await isEmpty();
	});
});
