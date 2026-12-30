import { fireEvent, render, screen } from '@testing-library/angular';
import { HlmCalendarImports } from '../index';

const imports = [...HlmCalendarImports];
const LABEL = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });

const previousButton = (): HTMLElement => screen.getByRole('button', { name: 'Go to the previous month' });
const nextButton = (): HTMLElement => screen.getByRole('button', { name: 'Go to the next month' });
const grids = (): HTMLElement[] => screen.getAllByRole('grid');
const dateButton = (date: Date): HTMLButtonElement =>
	screen.getByRole<HTMLButtonElement>('button', { name: new RegExp(`^(Today, )?${LABEL.format(date)}(, selected)?$`) });

function gridcell(date: Date): HTMLElement {
	const cell = dateButton(date).closest<HTMLElement>('[role="gridcell"]');
	if (cell === null) throw new Error('the day button is not inside a grid cell');
	return cell;
}

async function clickNext(times: number): Promise<void> {
	for (let count = 0; count < times; count++) {
		fireEvent.click(nextButton());
		await Promise.resolve();
	}
}

describe('HlmCalendar (react-day-picker examples)', () => {
	describe('DefaultMonth', () => {
		it('should display September 1979 [rdp-454]', async () => {
			await render(`<hlm-calendar [defaultFocusedDate]="month" />`, {
				imports,
				componentProperties: { month: new Date(1979, 8) },
			});
			expect(screen.getByRole('grid', { name: 'September 1979' })).toBeInTheDocument();
		});
	});

	describe('FixedWeeks', () => {
		it('should render 7 rows [rdp-478]', async () => {
			await render(`<hlm-calendar fixedWeeks [today]="today" />`, {
				imports,
				componentProperties: { today: new Date(2021, 10, 25) },
			});
			expect(screen.getAllByRole('row', { hidden: true })).toHaveLength(7);
		});
	});

	describe('TestCase2585', () => {
		it('should render 42*12 days [rdp-654]', async () => {
			await render(`<hlm-calendar [defaultFocusedDate]="month" fixedWeeks numberOfMonths="12" />`, {
				imports,
				componentProperties: { month: new Date(2026, 1) },
			});
			expect(screen.getAllByRole('gridcell', { hidden: true })).toHaveLength(42 * 12);
		});
	});

	describe('FromToMonth', () => {
		const bounded = (): Promise<unknown> =>
			render(`<hlm-calendar [defaultFocusedDate]="start" [min]="start" [max]="end" />`, {
				imports,
				componentProperties: { start: new Date(2015, 5), end: new Date(2015, 10, 30) },
			});

		it('the previous button should be disabled [rdp-488]', async () => {
			await bounded();
			expect(previousButton()).toHaveAttribute('aria-disabled', 'true');
		});

		it('the next button should be enabled [rdp-489]', async () => {
			await bounded();
			expect(nextButton()).not.toHaveAttribute('aria-disabled', 'true');
		});

		it('the previous button should not be disabled [rdp-490]', async () => {
			await bounded();
			await clickNext(5);
			expect(await screen.findByRole('grid', { name: 'November 2015' })).toBeInTheDocument();
			expect(previousButton()).not.toHaveAttribute('aria-disabled', 'true');
		});

		it('the next button should be disabled [rdp-491]', async () => {
			await bounded();
			await clickNext(5);
			expect(await screen.findByRole('grid', { name: 'November 2015' })).toBeInTheDocument();
			expect(nextButton()).toHaveAttribute('aria-disabled', 'true');
		});
	});

	describe('FromToYear', () => {
		const bounded = (): Promise<unknown> =>
			render(`<hlm-calendar [defaultFocusedDate]="start" [min]="start" [max]="end" [today]="today" />`, {
				imports,
				componentProperties: {
					start: new Date(2024, 0),
					end: new Date(2026, 11, 31),
					today: new Date(2025, 10, 25),
				},
			});

		it('the previous month button should be disabled [rdp-492]', async () => {
			await bounded();
			expect(previousButton()).toHaveAttribute('aria-disabled', 'true');
		});

		it('the next month button should not be disabled [rdp-493]', async () => {
			await bounded();
			expect(nextButton()).not.toHaveAttribute('aria-disabled', 'true');
		});

		it('the previous month button should not be disabled [rdp-494]', async () => {
			await bounded();
			await clickNext(35);
			expect(await screen.findByRole('grid', { name: 'December 2026' })).toBeInTheDocument();
			expect(previousButton()).not.toHaveAttribute('aria-disabled', 'true');
		});

		it('the next month button should be disabled [rdp-495]', async () => {
			await bounded();
			await clickNext(35);
			expect(await screen.findByRole('grid', { name: 'December 2026' })).toBeInTheDocument();
			expect(nextButton()).toHaveAttribute('aria-disabled', 'true');
		});
	});

	describe('ModifiersDisabled', () => {
		it('the day %s should be disabled [rdp-560]', async () => {
			await render(`<hlm-calendar mode="range" [today]="today" [dateDisabled]="weekend" />`, {
				imports,
				componentProperties: {
					today: new Date(2024, 6, 22),
					weekend: (date: Date) => date.getDay() === 0 || date.getDay() === 6,
				},
			});
			for (const day of [6, 13, 20, 27]) expect(dateButton(new Date(2024, 6, day))).toBeDisabled();
			expect(dateButton(new Date(2024, 6, 22))).not.toBeDisabled();
		});
	});

	describe('MultipleMonths', () => {
		const twoMonths = (): Promise<unknown> =>
			render(`<hlm-calendar numberOfMonths="2" [today]="today" />`, {
				imports,
				componentProperties: { today: new Date(2023, 11, 3) },
			});

		it('should render 2 grids [rdp-578]', async () => {
			await twoMonths();
			expect(grids()).toHaveLength(2);
		});

		it('the first grid should be November [rdp-579]', async () => {
			await twoMonths();
			expect(grids()[0]).toHaveAccessibleName('December 2023');
		});

		it('the second grid should be December [rdp-580]', async () => {
			await twoMonths();
			expect(grids()[1]).toHaveAccessibleName('January 2024');
		});

		it('the first month should be October [rdp-581]', async () => {
			await twoMonths();
			fireEvent.click(previousButton());
			expect(await screen.findByRole('grid', { name: 'November 2023' })).toBe(grids()[0]);
		});

		it('the first month should be November [rdp-582]', async () => {
			await twoMonths();
			fireEvent.click(previousButton());
			await screen.findByRole('grid', { name: 'November 2023' });
			expect(grids()[1]).toHaveAccessibleName('December 2023');
		});
	});

	describe('MultipleMonthsPaged', () => {
		const twoMonths = (): Promise<unknown> =>
			render(`<hlm-calendar numberOfMonths="2" [today]="today" />`, {
				imports,
				componentProperties: { today: new Date(2021, 10, 25) },
			});

		it('should render 2 grids [rdp-583]', async () => {
			await twoMonths();
			expect(grids()).toHaveLength(2);
		});

		it('the first grid should be November [rdp-584]', async () => {
			await twoMonths();
			expect(grids()[0]).toHaveAccessibleName('November 2021');
		});

		it('the second grid should be December [rdp-585]', async () => {
			await twoMonths();
			expect(grids()[1]).toHaveAccessibleName('December 2021');
		});
	});

	describe('OutsideDays', () => {
		it('should display the outside day [rdp-590]', async () => {
			await render(`<hlm-calendar [today]="today" />`, {
				imports,
				componentProperties: { today: new Date(2021, 10, 25) },
			});
			expect(gridcell(new Date(2021, 9, 31))).toBeInTheDocument();
			expect(gridcell(new Date(2021, 9, 31))).toHaveAttribute('data-outside', '');
		});
	});

	describe('Single', () => {
		const day = new Date(2021, 10, 1);
		const single = (template: string, properties: Record<string, unknown> = {}): Promise<unknown> =>
			render(template, { imports, componentProperties: { today: new Date(2021, 10, 25), ...properties } });

		it('should appear as selected [rdp-630]', async () => {
			await single(`<hlm-calendar mode="single" [today]="today" />`);
			fireEvent.click(dateButton(day));
			await vi.waitFor(() => expect(dateButton(day)).toHaveFocus());
			expect(gridcell(day)).toHaveAttribute('aria-selected', 'true');
			expect(gridcell(day)).toHaveAttribute('data-selected', '');
		});

		it('should not appear as selected [rdp-631]', async () => {
			await single(`<hlm-calendar mode="single" [today]="today" />`);
			fireEvent.click(dateButton(day));
			await vi.waitFor(() => expect(gridcell(day)).toHaveAttribute('aria-selected', 'true'));
			fireEvent.click(dateButton(day));
			await vi.waitFor(() => expect(gridcell(day)).toHaveAttribute('aria-selected', 'false'));
			expect(gridcell(day)).not.toHaveAttribute('data-selected');
		});

		it('should appear as selected [rdp-636]', async () => {
			await single(`<hlm-calendar mode="single" required [today]="today" />`);
			fireEvent.click(dateButton(day));
			await vi.waitFor(() => expect(gridcell(day)).toHaveAttribute('aria-selected', 'true'));
		});

		it('should appear as selected [rdp-637]', async () => {
			const changed = vi.fn();
			await single(`<hlm-calendar mode="single" required [today]="today" (valueChange)="changed($event)" />`, {
				changed,
			});
			fireEvent.click(dateButton(day));
			await vi.waitFor(() => expect(gridcell(day)).toHaveAttribute('aria-selected', 'true'));
			fireEvent.click(dateButton(day));
			await Promise.resolve();
			expect(gridcell(day)).toHaveAttribute('aria-selected', 'true');
			expect(changed).toHaveBeenCalledTimes(1);
		});
	});
});
