import { fireEvent, render, screen } from '@testing-library/angular';
import { userEvent } from 'vitest/browser';
import { HlmCalendarImports } from '../index';

const imports = [...HlmCalendarImports];
const LABEL = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });

const previousButton = (): HTMLElement => screen.getByRole('button', { name: 'Go to the previous month' });
const nextButton = (): HTMLElement => screen.getByRole('button', { name: 'Go to the next month' });
const dateButton = (date: Date): HTMLButtonElement =>
	screen.getByRole<HTMLButtonElement>('button', { name: new RegExp(`^(Today, )?${LABEL.format(date)}(, selected)?$`) });

function gridcell(date: Date): HTMLElement {
	const cell = dateButton(date).closest<HTMLElement>('[role="gridcell"]');
	if (cell === null) throw new Error('the day button is not inside a grid cell');
	return cell;
}

async function selected(date: Date): Promise<void> {
	await vi.waitFor(() => expect(gridcell(date)).toHaveAttribute('aria-selected', 'true'));
}

async function single(today: Date): Promise<void> {
	await render(`<hlm-calendar mode="single" [today]="today" />`, { imports, componentProperties: { today } });
}

describe('HlmCalendar (react-day-picker example cases)', () => {
	describe('CustomSingle', () => {
		const today = new Date(2021, 10, 25);

		it('the gridcell should appear as selected [rdp-448]', async () => {
			await single(today);
			expect(gridcell(today)).not.toHaveAttribute('aria-selected', 'true');
			fireEvent.click(dateButton(today));
			await selected(today);
		});

		it('should not appear as selected [rdp-450]', async () => {
			await single(today);
			fireEvent.click(dateButton(today));
			await selected(today);
			fireEvent.click(dateButton(today));
			await vi.waitFor(() => expect(gridcell(today)).not.toHaveAttribute('aria-selected', 'true'));
		});
	});

	describe('FocusRecursive', () => {
		it('the first selected day should have focus [rdp-479]', async () => {
			const last = new Date(2022, 5, 26);
			await render(
				`<hlm-calendar mode="single" [today]="today" [defaultFocusedDate]="today" [dateDisabled]="disabled" />`,
				{
					imports,
					componentProperties: {
						today: new Date(2022, 5, 1),
						disabled: (date: Date) => date.getTime() === new Date(2022, 5, 4).getTime() || date > last,
					},
				},
			);
			expect(nextButton()).toBeDisabled();
			await userEvent.tab();
			await userEvent.tab();
			expect(document.activeElement).toBe(dateButton(new Date(2022, 5, 1)));
			for (const day of [8, 15, 22, 22]) {
				await userEvent.keyboard('{ArrowDown}');
				await vi.waitFor(() => expect(document.activeElement).toBe(dateButton(new Date(2022, 5, day))));
			}
			expect(document.activeElement).toBe(dateButton(new Date(2022, 5, 22)));
		});
	});

	async function appearsAsSelected(today: Date, day: Date): Promise<void> {
		await single(today);
		await userEvent.click(dateButton(day));
		await selected(day);
		expect(document.activeElement).toBe(dateButton(day));
		expect(gridcell(day)).toHaveAttribute('data-selected', '');
	}

	async function doesNotAppearAsSelected(today: Date, day: Date): Promise<void> {
		await single(today);
		await userEvent.click(dateButton(day));
		await selected(day);
		await userEvent.click(dateButton(day));
		await vi.waitFor(() => expect(gridcell(day)).not.toHaveAttribute('aria-selected', 'true'));
		expect(gridcell(day)).not.toHaveAttribute('data-selected');
	}

	describe('SingleControlled', () => {
		it('should appear as selected [rdp-632]', () => appearsAsSelected(new Date(2024, 10, 25), new Date(2024, 10, 1)));

		it('should not appear as selected [rdp-633]', () =>
			doesNotAppearAsSelected(new Date(2024, 10, 25), new Date(2024, 10, 1)));
	});

	describe('SingleMockDate', () => {
		it('should appear as selected [rdp-634]', () => appearsAsSelected(new Date(2021, 10, 25), new Date(2021, 10, 1)));

		it('should not appear as selected [rdp-635]', () =>
			doesNotAppearAsSelected(new Date(2021, 10, 25), new Date(2021, 10, 1)));
	});

	describe('Spanish', () => {
		const today = new Date(2021, 10, 25);

		it('should localize the caption in Spanish [rdp-638]', async () => {
			await render(`<hlm-calendar locale="es" [today]="today" />`, { imports, componentProperties: { today } });
			expect(screen.getByRole('grid')).toHaveAccessibleName('noviembre de 2021');
		});

		it('should have "domingo" as first day of week [rdp-639]', async () => {
			await render(`<hlm-calendar locale="es" weekStartsOn="0" [today]="today" />`, {
				imports,
				componentProperties: { today },
			});
			expect(screen.getAllByRole('columnheader')[0]).toHaveAttribute('abbr', 'domingo');
		});
	});

	describe('Start', () => {
		const today = new Date(2021, 10, 25);

		it('should display the next month button [rdp-640]', async () => {
			await single(today);
			expect(nextButton()).toBeVisible();
			expect(nextButton()).not.toHaveAttribute('aria-disabled', 'true');
			expect(nextButton()).toBeEnabled();
		});

		it('should display the previous month buttons [rdp-641]', async () => {
			await single(today);
			expect(previousButton()).toBeVisible();
			expect(previousButton()).not.toHaveAttribute('aria-disabled', 'true');
			expect(previousButton()).toBeEnabled();
		});

		it('should appear as selected [rdp-642]', async () => {
			const day = new Date(2021, 10, 1);
			await single(today);
			fireEvent.click(dateButton(day));
			await selected(day);
		});
	});

	describe('StartEndMonths', () => {
		const bounded = (): Promise<unknown> =>
			render(`<hlm-calendar [today]="today" [defaultFocusedDate]="start" [min]="start" [max]="end" />`, {
				imports,
				componentProperties: {
					today: new Date(2026, 0, 15),
					start: new Date(2024, 0, 1),
					end: new Date(2025, 11, 31),
				},
			});

		it('the first month should be January 2024 [rdp-643]', async () => {
			await bounded();
			expect(screen.getByRole('grid', { name: 'January 2024' })).toBeInTheDocument();
			expect(gridcell(new Date(2024, 0, 31))).toBeInTheDocument();
		});

		it('the last month should be December 2025 [rdp-644]', async () => {
			await bounded();
			for (let count = 0; count < 24; count++) {
				fireEvent.click(nextButton());
				await Promise.resolve();
			}
			expect(await screen.findByRole('grid', { name: 'December 2025' })).toBeInTheDocument();
			expect(gridcell(new Date(2025, 11, 31))).toBeInTheDocument();
		});
	});

	describe('TestCase2047', () => {
		const disabledDate = new Date(2024, 5, 10);
		const disabledSelected = (): Promise<unknown> =>
			render(
				`<hlm-calendar mode="single" required [defaultFocusedDate]="month" [defaultValue]="day" [dateDisabled]="disabled" />`,
				{
					imports,
					componentProperties: {
						month: new Date(2024, 5, 1),
						day: disabledDate,
						disabled: (date: Date) => date.getTime() === disabledDate.getTime(),
					},
				},
			);

		it('disabled date renders with selected modifier [rdp-648]', async () => {
			await disabledSelected();
			expect(dateButton(disabledDate)).toBeDisabled();
			expect(gridcell(disabledDate)).toHaveAttribute('aria-selected', 'true');
		});

		it('the disabled day should not have focused modifier [rdp-649]', async () => {
			await disabledSelected();
			await userEvent.click(dateButton(disabledDate), { force: true });
			expect(gridcell(disabledDate)).not.toHaveAttribute('data-focused');
			expect(document.activeElement).not.toBe(dateButton(disabledDate));
		});
	});

	describe('TestCase2389', () => {
		const day = new Date(2024, 9, 10);
		const moved = async (): Promise<void> => {
			await render(`<hlm-calendar mode="range" [today]="today" [min]="start" [max]="end" />`, {
				imports,
				componentProperties: {
					today: new Date(2024, 8, 6),
					start: new Date(2024, 6, 1),
					end: new Date(2025, 6, 31),
				},
			});
			fireEvent.click(nextButton());
			await screen.findByRole('grid', { name: 'October 2024' });
		};

		it('should display the next month [rdp-650]', async () => {
			await moved();
			expect(screen.getByRole('grid', { name: 'October 2024' })).toBeVisible();
		});

		it('should select the day [rdp-651]', async () => {
			await moved();
			fireEvent.click(dateButton(day));
			await selected(day);
		});

		it('should still display the next month [rdp-652]', async () => {
			await moved();
			fireEvent.click(dateButton(day));
			await selected(day);
			expect(screen.getByRole('grid', { name: 'October 2024' })).toBeVisible();
		});
	});

	describe('Testcase1567', () => {
		it('the button should have focus [rdp-657]', async () => {
			await render(
				`<div>
					<hlm-calendar mode="range" numberOfMonths="2" [defaultValue]="range" [min]="start" />
					<button type="button">I should be focusable</button>
				</div>`,
				{
					imports,
					componentProperties: {
						range: { start: new Date(2022, 8, 25), end: new Date(2022, 9, 1) },
						start: new Date(2020, 5, 1),
					},
				},
			);
			await userEvent.tab();
			await userEvent.tab();
			await userEvent.tab();
			expect(document.activeElement).toHaveAttribute('aria-label', 'Sunday, September 25, 2022, selected');
			await userEvent.tab();
			expect(document.activeElement).toBe(screen.getByRole('button', { name: 'I should be focusable' }));
		});
	});
});
