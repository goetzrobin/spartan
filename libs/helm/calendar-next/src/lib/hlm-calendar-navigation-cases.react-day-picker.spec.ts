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

async function single(today: Date): Promise<void> {
	await render(`<hlm-calendar mode="single" [today]="today" />`, { imports, componentProperties: { today } });
}

describe('HlmCalendar (react-day-picker navigation cases)', () => {
	describe('FocusedDisabledNav', () => {
		const today = new Date(2025, 2, 8);
		const bounded = (): Promise<unknown> =>
			render(`<hlm-calendar mode="single" [today]="today" [min]="start" [max]="end" />`, {
				imports,
				componentProperties: { today, start: new Date(2025, 0, 1), end: new Date(2025, 2, 31) },
			});

		it('focuses the previous button [rdp-480]', async () => {
			await bounded();
			await userEvent.tab();
			expect(document.activeElement).toBe(previousButton());
		});

		it('does not focus the aria-disabled navigation button [rdp-481]', async () => {
			await bounded();
			await userEvent.tab();
			await userEvent.tab();
			expect(document.activeElement).not.toBe(nextButton());
			expect(document.activeElement).not.toBe(previousButton());
		});

		it("focuses today's date after the previous button [rdp-482]", async () => {
			await bounded();
			await userEvent.tab();
			await userEvent.tab();
			expect(document.activeElement).toBe(dateButton(today));
		});

		describe('when pressing the disabled navigation button', () => {
			const pressed = async (): Promise<void> => {
				await bounded();
				await userEvent.tab();
				await userEvent.keyboard('{Enter}');
				await screen.findByRole('grid', { name: 'February 2025' });
				await userEvent.tab();
				expect(document.activeElement).toBe(nextButton());
				await userEvent.keyboard('{Enter}');
				await screen.findByRole('grid', { name: 'March 2025' });
				await userEvent.keyboard('{Enter}');
			};

			it('keeps focus on the disabled navigation button [rdp-483]', async () => {
				await pressed();
				expect(nextButton()).toHaveFocus();
				expect(screen.getByRole('grid')).toHaveAccessibleName('March 2025');
			});

			it('does not disable the navigation button element [rdp-485]', async () => {
				await pressed();
				expect(nextButton()).toHaveAttribute('aria-disabled', 'true');
				expect(nextButton()).toHaveProperty('disabled', false);
				expect(nextButton()).not.toHaveAttribute('disabled');
				expect(nextButton()).toHaveAttribute('tabindex', '-1');
				expect(previousButton()).not.toHaveAttribute('tabindex');
			});

			it("does not focus today's date [rdp-486]", async () => {
				await pressed();
				expect(dateButton(today)).not.toHaveFocus();
			});
		});

		it('marks the disabled navigation button as aria-disabled [rdp-484]', async () => {
			await bounded();
			expect(nextButton()).toHaveAttribute('aria-disabled', 'true');
			expect(previousButton()).not.toHaveAttribute('aria-disabled');
		});
	});

	describe('ModifiersToday', () => {
		const today = new Date(2022, 5, 10);

		it('it should add the default class name for today [rdp-563]', async () => {
			await single(today);
			expect(gridcell(today)).toHaveAttribute('data-today', '');
		});

		it('it should have exactly one ".day_today" class [rdp-564]', async () => {
			await single(today);
			expect(document.querySelectorAll('[role="gridcell"][data-today]')).toHaveLength(1);
		});
	});

	describe('Rtl', () => {
		const arabic = { nextMonthLabel: 'اذهب إلى الشهر التالي', previousMonthLabel: 'اذهب إلى الشهر السابق' };
		const rtl = (): Promise<unknown> =>
			render(`<hlm-calendar dir="rtl" locale="ar-EG-u-nu-latn" [labels]="labels" [today]="today" />`, {
				imports,
				componentProperties: { today: new Date(2021, 10, 25), labels: arabic },
			});

		it('should display the next month [rdp-625]', async () => {
			await rtl();
			expect(screen.getByRole('grid')).toHaveAccessibleName('نوفمبر 2021');
			fireEvent.click(screen.getByRole('button', { name: arabic.nextMonthLabel }));
			expect(await screen.findByRole('grid', { name: 'ديسمبر 2021' })).toBeInTheDocument();
		});

		it('should display the previous month [rdp-626]', async () => {
			await rtl();
			fireEvent.click(screen.getByRole('button', { name: arabic.previousMonthLabel }));
			expect(await screen.findByRole('grid', { name: 'أكتوبر 2021' })).toBeInTheDocument();
		});
	});
});
