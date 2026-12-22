import { screen } from '@testing-library/angular';
import { userEvent } from 'vitest/browser';
import { field, inputGroup, popup, shown, trigger } from './hlm-date-picker-host.test';

const shownDate = (): HTMLElement => screen.getByTestId('trigger');
const daysInMonth = (): HTMLElement[] =>
	Array.from(document.querySelectorAll<HTMLElement>('hlm-calendar [data-brn-calendar-day]:not([data-outside])'));
const isSet = async (): Promise<void> => {
	await vi.waitFor(() => expect(shownDate()).not.toHaveAttribute('data-placeholder'));
};
const isEmpty = async (): Promise<void> => {
	await vi.waitFor(() => expect(shownDate()).toHaveAttribute('data-placeholder'));
};

const type = async (text: string): Promise<void> => {
	await userEvent.click(field());
	await userEvent.keyboard(text);
};

const blur = (): void => {
	field().blur();
};

async function pick(monthValue: string): Promise<void> {
	await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Choose the Month' }), monthValue);
}

describe('date picker: single - trigger', () => {
	it('opens the calendar and selects a date [old-dp-13]', async () => {
		await shown(`<hlm-date-picker>${trigger()}${popup()}</hlm-date-picker>`);
		await isEmpty();
		expect(shownDate()).toHaveTextContent('Pick a date');
		await userEvent.click(shownDate());
		await screen.findByTestId('calendar');
		const day = daysInMonth().find((button) => button.textContent?.trim() === '15');
		if (day === undefined) throw new Error('the 15th is not shown');
		await userEvent.click(day);
		await isSet();
		expect(shownDate()).toHaveTextContent(/ 15 \d{4}$/);
	});

	it('keeps the focused month when navigating to a shorter month via the dropdown [old-dp-14]', async () => {
		await shown(
			`<hlm-date-picker [defaultValue]="date">${trigger()}${popup('captionLayout="dropdown"')}</hlm-date-picker>`,
			{ date: new Date(2024, 7, 31) },
		);
		await isSet();
		await userEvent.click(shownDate());
		await screen.findByRole('grid', { name: 'August 2024' });
		expect(daysInMonth()).toHaveLength(31);
		await pick('10');
		await screen.findByRole('grid', { name: 'November 2024' });
		expect(screen.getByRole('combobox', { name: 'Choose the Month' })).toHaveValue('10');
		expect(daysInMonth()).toHaveLength(30);
		expect(daysInMonth().at(-1)).toHaveTextContent('30');
	});

	it('shows the picked month and focuses the min date instead of staying on the old month [old-dp-15]', async () => {
		await shown(
			`<hlm-date-picker [defaultValue]="date" [min]="min">${trigger()}${popup('captionLayout="dropdown"')}</hlm-date-picker>`,
			{ date: new Date(2024, 9, 19), min: new Date(2024, 7, 22) },
		);
		await userEvent.click(shownDate());
		await screen.findByRole('grid', { name: 'October 2024' });
		await pick('7');
		await screen.findByRole('grid', { name: 'August 2024' });
		expect(daysInMonth()).toHaveLength(31);
		await vi.waitFor(() => {
			const stops = daysInMonth().filter((day) => day.tabIndex === 0);
			expect(stops.map((day) => day.textContent?.trim())).toEqual(['22']);
		});
	});
});

describe('date picker: single - input', () => {
	const withInput = () =>
		shown(`<hlm-date-picker [editFormat]="editFormat" [parse]="parse">
			${inputGroup()}${trigger('id="date-trigger"')}${popup()}
		</hlm-date-picker>`);

	it('renders the input [old-dp-37]', async () => {
		await withInput();
		expect(field()).toBeInTheDocument();
		await isEmpty();
	});

	it('renders a textbox [rdp-501]', async () => {
		await withInput();
		expect(screen.getByRole('textbox')).toBe(field());
	});

	it('keeps the caret position while editing in the middle [old-dp-16]', async () => {
		await withInput();
		await type('15/06/2024');
		field().setSelectionRange(0, 0);
		await userEvent.keyboard('9');
		await vi.waitFor(() => expect(field()).toHaveValue('915/06/2024'));
		await new Promise((resolve) => setTimeout(resolve, 50));
		expect(field().selectionStart).toBe(1);
	});

	it('commits a typed date on blur and shows the display format [old-dp-17]', async () => {
		await withInput();
		await type('15/06/2024');
		blur();
		await vi.waitFor(() => expect(field()).toHaveValue('Sat Jun 15 2024'));
		await isSet();
	});

	it('commits on Enter and keeps focus, then blur shows the display format [old-dp-18]', async () => {
		await withInput();
		field().focus();
		await userEvent.keyboard('{ArrowDown}');
		await screen.findByTestId('calendar');
		await type('15/06/2024{Enter}');
		await vi.waitFor(() => expect(screen.queryByTestId('calendar')).toBeNull());
		expect(field()).toHaveFocus();
		expect(field()).toHaveValue('15/06/2024');
		await isSet();
		blur();
		await vi.waitFor(() => expect(field()).toHaveValue('Sat Jun 15 2024'));
		await isSet();
	});

	it('keeps the value when blurring after Enter (regression) [old-dp-19]', async () => {
		await withInput();
		await type('15/06/2024{Enter}');
		await vi.waitFor(() => expect(field()).toHaveValue('15/06/2024'));
		blur();
		await vi.waitFor(() => expect(field()).toHaveValue('Sat Jun 15 2024'));
		await isSet();
	});

	it('clears the value with the clear button [old-dp-20]', async () => {
		await withInput();
		await type('15/06/2024');
		blur();
		await isSet();
		await userEvent.click(screen.getByRole('button', { name: 'Clear date' }));
		await vi.waitFor(() => expect(field()).toHaveValue(''));
		await isEmpty();
	});

	it('keeps invalid text but leaves the model empty [old-dp-21]', async () => {
		await withInput();
		await type('not a date');
		blur();
		await new Promise((resolve) => setTimeout(resolve, 50));
		expect(field()).toHaveValue('not a date');
		await isEmpty();
	});
});
