import { fireEvent, render, screen } from '@testing-library/angular';
import { userEvent } from 'vitest/browser';
import { HlmCalendarImports } from '../index';

const imports = [...HlmCalendarImports];

const previousButton = (): HTMLElement => screen.getByRole('button', { name: 'Go to the previous month' });
const nextButton = (): HTMLElement => screen.getByRole('button', { name: 'Go to the next month' });

function dateButton(label: string): HTMLButtonElement {
	return screen.getByRole<HTMLButtonElement>('button', { name: label });
}

describe('HlmCalendar (react-day-picker DayPicker.test.tsx)', () => {
	it('should render a date picker component [rdp-1]', async () => {
		await render(`<hlm-calendar data-testid="day-picker" />`, { imports });
		expect(screen.getByTestId('day-picker')).toBeInTheDocument();
		expect(screen.getByTestId('day-picker')).toHaveAttribute('data-slot', 'calendar');
	});

	it('render the navigation and month grids [rdp-2]', async () => {
		await render(`<hlm-calendar />`, { imports });
		expect(screen.getByRole('navigation')).toBeInTheDocument();
		expect(screen.getByRole('grid')).toBeInTheDocument();
	});

	describe('when navigating with month callbacks', () => {
		it('calls onNextClick with the first day of the next month [rdp-21]', async () => {
			const nextClick = vi.fn();
			await render(`<hlm-calendar [defaultFocusedDate]="start" (nextClick)="nextClick($event)" />`, {
				imports,
				componentProperties: { start: new Date(2024, 0, 15), nextClick },
			});
			fireEvent.click(nextButton());
			expect(nextClick.mock.calls[0]?.[0]).toEqual(new Date(2024, 1, 1));
		});

		it('calls onPrevClick with the first day of the previous month [rdp-23]', async () => {
			const prevClick = vi.fn();
			await render(`<hlm-calendar [defaultFocusedDate]="start" (prevClick)="prevClick($event)" />`, {
				imports,
				componentProperties: { start: new Date(2024, 0, 15), prevClick },
			});
			fireEvent.click(nextButton());
			fireEvent.click(previousButton());
			expect(prevClick.mock.calls[0]?.[0]).toEqual(new Date(2024, 0, 1));
		});

		it('calls onMonthChange with the first day of the next month [rdp-22]', async () => {
			const monthChange = vi.fn();
			await render(`<hlm-calendar [defaultFocusedDate]="start" (monthChange)="monthChange($event)" />`, {
				imports,
				componentProperties: { start: new Date(2024, 0, 15), monthChange },
			});
			fireEvent.click(nextButton());
			expect(monthChange.mock.calls[0]?.[0]).toEqual(new Date(2024, 1, 1));
		});

		it('calls onMonthChange with the first day of the previous month [rdp-24]', async () => {
			const monthChange = vi.fn();
			await render(`<hlm-calendar [defaultFocusedDate]="start" (monthChange)="monthChange($event)" />`, {
				imports,
				componentProperties: { start: new Date(2024, 0, 15), monthChange },
			});
			fireEvent.click(nextButton());
			fireEvent.click(previousButton());
			expect(monthChange.mock.calls[1]?.[0]).toEqual(new Date(2024, 0, 1));
		});
	});

	describe('when the date picker is focused', () => {
		it('focus the previous button [rdp-26]', async () => {
			await render(`<hlm-calendar />`, { imports });
			await userEvent.tab();
			expect(document.activeElement).toBe(previousButton());
		});

		it('on RTL, focus the previous button [rdp-27]', async () => {
			await render(`<hlm-calendar dir="rtl" />`, { imports });
			await userEvent.tab();
			expect(document.activeElement).toBe(previousButton());
		});
	});

	describe('when the grid is focused', () => {
		it("should focus the today's date [rdp-28]", async () => {
			await render(`<hlm-calendar mode="single" [today]="today" />`, {
				imports,
				componentProperties: { today: new Date(2024, 1, 4) },
			});
			await userEvent.tab();
			await userEvent.tab();
			await userEvent.tab();
			expect(document.activeElement).toBe(dateButton('Today, Sunday, February 4, 2024'));
		});

		describe('when the today’s date is disabled', () => {
			const today = new Date(2024, 1, 4);
			const tabToGrid = async (): Promise<void> => {
				await userEvent.tab();
				await userEvent.tab();
				await userEvent.tab();
			};

			it('should focus the first day of the month [rdp-29]', async () => {
				await render(`<hlm-calendar mode="single" [today]="today" [dateDisabled]="today" />`, {
					imports,
					componentProperties: { today },
				});
				await tabToGrid();
				expect(document.activeElement).toBe(dateButton('Thursday, February 1, 2024'));
			});

			it('focuses the next enabled day with tabStop next-enabled-day, as 1.x', async () => {
				await render(
					`<hlm-calendar mode="single" tabStop="next-enabled-day" [today]="today" [dateDisabled]="today" />`,
					{
						imports,
						componentProperties: { today },
					},
				);
				await tabToGrid();
				expect(document.activeElement).toBe(dateButton('Monday, February 5, 2024'));
			});
		});
	});

	describe('when a disabled day is focused', () => {
		it('keyboard and mouse interactions do not select it [rdp-30]', async () => {
			const disabledDay = new Date(2024, 8, 5);
			const handleSelect = vi.fn();
			await render(
				`<hlm-calendar mode="single" [defaultFocusedDate]="disabledDay" [dateDisabled]="disabled" (valueChange)="handleSelect($event)" />`,
				{
					imports,
					componentProperties: {
						disabledDay,
						disabled: (date: Date) => date.getTime() === disabledDay.getTime(),
						handleSelect,
					},
				},
			);
			const disabledElement = dateButton('Thursday, September 5, 2024');
			disabledElement.focus();
			fireEvent.keyDown(disabledElement, { key: 'Enter' });
			fireEvent.click(disabledElement);
			expect(handleSelect).not.toHaveBeenCalled();
			expect(disabledElement).toBeDisabled();
			expect(disabledElement.closest('td')).toHaveAttribute('aria-disabled', 'true');
		});
	});

	it('places the month dropdown before the year dropdown by default [rdp-41]', async () => {
		await render(`<hlm-calendar captionLayout="dropdown" />`, { imports });
		const combos = screen.getAllByRole('combobox');
		expect(combos[0]).toHaveAttribute('aria-label', 'Choose the Month');
		expect(combos[1]).toHaveAttribute('aria-label', 'Choose the Year');
	});

	it('places the year dropdown before the month dropdown for year-first locales [rdp-42]', async () => {
		await render(`<hlm-calendar captionLayout="dropdown" locale="ja" />`, { imports });
		const combos = screen.getAllByRole('combobox');
		expect(combos[0]).toHaveAccessibleName('Choose the Year');
		expect(combos[1]).toHaveAccessibleName('Choose the Month');
	});

	describe('when using dropdowns with numberOfMonths > 1 (issue #2741)', () => {
		const dropdowns = async (): Promise<void> => {
			await render(`<hlm-calendar captionLayout="dropdown" numberOfMonths="2" [defaultFocusedDate]="start" />`, {
				imports,
				componentProperties: { start: new Date(2024, 0, 1) },
			});
		};
		const chooseJune = async (): Promise<HTMLElement[]> => {
			await dropdowns();
			const second = screen.getAllByRole('combobox', { name: 'Choose the Month' })[1];
			if (second === undefined) throw new Error('no second month dropdown');
			fireEvent.change(second, { target: { value: '5' } });
			return screen.findAllByRole('grid', { name: /2024/ });
		};
		const choose2025 = async (): Promise<HTMLElement[]> => {
			await dropdowns();
			const second = screen.getAllByRole('combobox', { name: 'Choose the Year' })[1];
			if (second === undefined) throw new Error('no second year dropdown');
			fireEvent.change(second, { target: { value: '2025' } });
			return screen.findAllByRole('grid', { name: /2025/ });
		};

		it('updates the first calendar to May 2024 [rdp-43]', async () => {
			expect((await chooseJune())[0]).toHaveAccessibleName('May 2024');
		});

		it('updates the second calendar to June 2024 [rdp-44]', async () => {
			expect((await chooseJune())[1]).toHaveAccessibleName('June 2024');
		});

		it('updates the first calendar to January 2025 [rdp-45]', async () => {
			expect((await choose2025())[0]).toHaveAccessibleName('January 2025');
		});

		it('updates the second calendar to February 2025 [rdp-46]', async () => {
			expect((await choose2025())[1]).toHaveAccessibleName('February 2025');
		});
	});

	describe('when using reversed dropdowns with numberOfMonths > 1 (issue #2741)', () => {
		const chooseJune = async (): Promise<HTMLElement[]> => {
			await render(
				`<hlm-calendar captionLayout="dropdown" numberOfMonths="2" reverseMonths [defaultFocusedDate]="start" />`,
				{ imports, componentProperties: { start: new Date(2024, 0, 1) } },
			);
			const second = screen.getAllByRole('combobox', { name: 'Choose the Month' })[1];
			if (second === undefined) throw new Error('no second month dropdown');
			fireEvent.change(second, { target: { value: '5' } });
			return screen.findAllByRole('grid', { name: /2024/ });
		};

		it('updates the first calendar to July 2024 [rdp-47]', async () => {
			expect((await chooseJune())[0]).toHaveAccessibleName('July 2024');
		});

		it('updates the second calendar to June 2024 [rdp-48]', async () => {
			expect((await chooseJune())[1]).toHaveAccessibleName('June 2024');
		});
	});

	describe('getMonths', () => {
		it('should handle reverse months [rdp-150]', async () => {
			await render(`<hlm-calendar numberOfMonths="2" reverseMonths [defaultFocusedDate]="start" />`, {
				imports,
				componentProperties: { start: new Date(2023, 4, 1) },
			});
			const grids = screen.getAllByRole('grid');
			expect(grids).toHaveLength(2);
			expect(grids[0]).toHaveAccessibleName('June 2023');
			expect(grids[1]).toHaveAccessibleName('May 2023');
		});
	});

	describe('when navLayout is not set', () => {
		it('renders navigation before the month [rdp-52]', async () => {
			await render(`<hlm-calendar [today]="today" />`, {
				imports,
				componentProperties: { today: new Date(2024, 1, 4) },
			});
			expect(screen.getByRole('navigation').nextElementSibling).toHaveTextContent('February 2024');
		});
	});
});
