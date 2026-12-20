import { fireEvent, render, screen, within } from '@testing-library/angular';
import { HlmCalendarImports, provideHlmCalendarConfig } from '../index';

const imports = [...HlmCalendarImports];

const monthDropdowns = (): HTMLSelectElement[] =>
	screen.getAllByRole<HTMLSelectElement>('combobox', { name: 'Choose the Month' });
const monthDropdown = (): HTMLSelectElement =>
	screen.getByRole<HTMLSelectElement>('combobox', { name: 'Choose the Month' });
const yearDropdown = (): HTMLSelectElement =>
	screen.getByRole<HTMLSelectElement>('combobox', { name: 'Choose the Year' });
const grid = (): HTMLElement => screen.getByRole('grid');
const nextButton = (): HTMLElement => screen.getByRole('button', { name: 'Go to the next month' });

async function selectOptions(select: HTMLSelectElement | undefined, name: string): Promise<void> {
	if (select === undefined) throw new Error(`no dropdown to choose ${name} from`);
	const option = within(select).getByRole<HTMLOptionElement>('option', { name });
	if (!option.disabled) fireEvent.change(select, { target: { value: option.value } });
	await Promise.resolve();
}

describe('HlmCalendar (react-day-picker dropdown examples)', () => {
	describe('CustomDropdown', () => {
		const today = new Date(2015, 6, 1);
		beforeEach(async () => {
			await render(`<hlm-calendar captionLayout="dropdown" [today]="today" />`, {
				imports,
				componentProperties: { today },
			});
		});

		it('should display the month dropdown [rdp-440]', () => {
			expect(monthDropdown()).toBeInTheDocument();
		});

		it('should display the year dropdown [rdp-441]', () => {
			expect(yearDropdown()).toBeInTheDocument();
		});

		it('change month [rdp-442]', async () => {
			expect(grid()).toHaveAccessibleName('July 2015');
			await selectOptions(yearDropdown(), '2000');
			await selectOptions(monthDropdown(), 'Dec');
			await screen.findByRole('grid', { name: 'December 2000' });
			expect(grid()).toHaveAccessibleName('December 2000');
		});
	});

	describe('Dropdown', () => {
		beforeEach(async () => {
			await render(
				`<hlm-calendar captionLayout="dropdown" [today]="today" [defaultFocusedDate]="start" [startMonth]="start" [endMonth]="end" />`,
				{
					imports,
					componentProperties: {
						today: new Date(2015, 6, 1),
						start: new Date(2024, 6, 1),
						end: new Date(2025, 9, 31),
					},
				},
			);
		});

		it('should display the month dropdown [rdp-462]', () => {
			expect(monthDropdown()).toBeInTheDocument();
		});

		it('should display the year dropdown [rdp-463]', () => {
			expect(yearDropdown()).toBeInTheDocument();
		});

		it('should disable the months before startMonth [rdp-464]', () => {
			for (const month of ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun']) {
				expect(within(monthDropdown()).getByRole('option', { name: month })).toBeDisabled();
			}
			expect(within(monthDropdown()).getByRole('option', { name: 'Jul' })).toBeEnabled();
		});

		it('should disable the months after endMonth [rdp-465]', async () => {
			await selectOptions(yearDropdown(), '2025');
			await screen.findByRole('grid', { name: 'July 2025' });
			for (const month of ['Nov', 'Dec']) {
				expect(within(monthDropdown()).getByRole('option', { name: month })).toBeDisabled();
			}
			expect(within(monthDropdown()).getByRole('option', { name: 'Oct' })).toBeEnabled();
		});

		describe('when choosing a month', () => {
			it('should display the month [rdp-466]', async () => {
				await selectOptions(monthDropdown(), 'Dec');
				await screen.findByRole('grid', { name: 'December 2024' });
				expect(grid()).toHaveAccessibleName('December 2024');
			});
		});

		describe('when choosing a year', () => {
			it('should display the year [rdp-467]', async () => {
				await selectOptions(yearDropdown(), '2025');
				await screen.findByRole('grid', { name: 'July 2025' });
				expect(grid()).toHaveAccessibleName('July 2025');
			});

			it('should display the first available month when selecting a month before startMonth [rdp-468]', async () => {
				await selectOptions(yearDropdown(), '2025');
				await screen.findByRole('grid', { name: 'July 2025' });
				await selectOptions(monthDropdown(), 'Jan');
				await screen.findByRole('grid', { name: 'January 2025' });
				await selectOptions(yearDropdown(), '2024');
				await screen.findByRole('grid', { name: 'July 2024' });
				expect(grid()).toHaveAccessibleName('July 2024');
				expect(monthDropdown().value).toEqual('6');
				expect(yearDropdown().value).toEqual('2024');
			});

			it('should display the last available month when selecting a month after endMonth [rdp-469]', async () => {
				await selectOptions(monthDropdown(), 'Dec');
				await screen.findByRole('grid', { name: 'December 2024' });
				await selectOptions(yearDropdown(), '2025');
				await screen.findByRole('grid', { name: 'October 2025' });
				expect(grid()).toHaveAccessibleName('October 2025');
				expect(monthDropdown().value).toEqual('9');
				expect(yearDropdown().value).toEqual('2025');
			});
		});

		describe('when choosing a disabled month', () => {
			it('should display the first available month [rdp-470]', async () => {
				await selectOptions(monthDropdown(), 'Feb');
				expect(grid()).toHaveAccessibleName('July 2024');
				expect(monthDropdown().value).toEqual('6');
			});
		});
	});

	describe('DropdownMonths', () => {
		beforeEach(async () => {
			await render(`<hlm-calendar captionLayout="dropdown-months" [today]="today" />`, {
				imports,
				componentProperties: { today: new Date(2015, 11, 1) },
			});
		});

		it('should display the month dropdown [rdp-471]', () => {
			expect(monthDropdown()).toBeInTheDocument();
			expect(screen.queryByRole('combobox', { name: 'Choose the Year' })).toBeNull();
		});

		it('should allow all months [rdp-472]', async () => {
			expect(grid()).toHaveAccessibleName('December 2015');
			fireEvent.click(nextButton());
			await screen.findByRole('grid', { name: 'January 2016' });
			expect(grid()).toHaveAccessibleName('January 2016');
		});
	});

	describe('DropdownMultipleMonths', () => {
		beforeEach(async () => {
			await render(
				`<hlm-calendar captionLayout="dropdown" numberOfMonths="5" [today]="today" [defaultFocusedDate]="start" [min]="first" [max]="last" />`,
				{
					imports,
					componentProperties: {
						today: new Date(2023, 9, 16),
						start: new Date(2024, 6, 1),
						first: new Date(2023, 6, 1),
						last: new Date(2025, 9, 31),
					},
				},
			);
		});

		describe('when choosing a month from the first dropdown', () => {
			it('should display the month in the first dropdown [rdp-473]', async () => {
				await selectOptions(monthDropdowns()[0], 'Jan');
				expect(await screen.findByRole('grid', { name: 'January 2024' })).toBeInTheDocument();
				expect(screen.getAllByRole('grid')[0]).toHaveAccessibleName('January 2024');
			});
		});

		describe('when choosing a month from the third dropdown', () => {
			it('should display the month selected the third dropdown [rdp-474]', async () => {
				await selectOptions(monthDropdowns()[2], 'Oct');
				expect(await screen.findByRole('grid', { name: 'October 2024' })).toBeInTheDocument();
				expect(screen.getAllByRole('grid')[2]).toHaveAccessibleName('October 2024');
			});
		});
	});
});

describe('HlmCalendar (react-day-picker getYearOptions)', () => {
	const years = (): { value: number; label: string | undefined; disabled: boolean }[] =>
		within(yearDropdown())
			.getAllByRole<HTMLOptionElement>('option')
			.map((option) => ({
				value: Number(option.value),
				label: option.textContent?.trim(),
				disabled: option.disabled,
			}));
	const threeYears = [provideHlmCalendarConfig({ yearsBefore: 1, yearsAfter: 1 })];
	const today = new Date(2023, 5, 15);

	it('return reversed dropdown options when reverse is true [rdp-188]', async () => {
		await render(`<hlm-calendar captionLayout="dropdown" reverseYears [today]="today" />`, {
			imports,
			providers: threeYears,
			componentProperties: { today },
		});
		expect(years()).toEqual([
			{ value: 2024, label: '2024', disabled: false },
			{ value: 2023, label: '2023', disabled: false },
			{ value: 2022, label: '2022', disabled: false },
		]);
		expect(yearDropdown().value).toBe('2023');
	});

	it('lists the years from the first to the last when reverseYears is not set', async () => {
		await render(`<hlm-calendar captionLayout="dropdown" [today]="today" />`, {
			imports,
			providers: threeYears,
			componentProperties: { today },
		});
		expect(years().map((year) => year.value)).toEqual([2022, 2023, 2024]);
	});
});

describe('HlmCalendar year select bounds (react-day-picker getNavMonths)', () => {
	const today = new Date(2023, 5, 15);
	const values = (): number[] =>
		within(yearDropdown())
			.getAllByRole<HTMLOptionElement>('option')
			.map((option) => Number(option.value));

	it('"endMonth" should be the end of this year [rdp-157]', async () => {
		await render(`<hlm-calendar captionLayout="dropdown" [today]="today" />`, {
			imports,
			componentProperties: { today },
		});
		expect(values()[0]).toBe(1923);
		expect(values().at(-1)).toBe(2023);
	});

	it('starts the years at startMonth and ends them at endMonth', async () => {
		await render(`<hlm-calendar captionLayout="dropdown" [today]="today" [startMonth]="start" [endMonth]="end" />`, {
			imports,
			componentProperties: { today, start: new Date(2020, 2, 1), end: new Date(2027, 7, 1) },
		});
		expect(values()).toEqual([2020, 2021, 2022, 2023, 2024, 2025, 2026, 2027]);
	});

	it('lists 100 years back and 10 ahead, as 1.x, with yearsAfter 10 in the config', async () => {
		await render(`<hlm-calendar captionLayout="dropdown" [today]="today" />`, {
			imports,
			providers: [provideHlmCalendarConfig({ yearsAfter: 10 })],
			componentProperties: { today },
		});
		expect(values()).toHaveLength(111);
		expect(values()[0]).toBe(1923);
		expect(values().at(-1)).toBe(2033);
	});
});
