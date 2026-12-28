import { fireEvent, render, screen } from '@testing-library/angular';
import { HlmCalendarImports } from '../index';

const imports = [...HlmCalendarImports];
const LABEL = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });

const dateButton = (date: Date): HTMLButtonElement =>
	screen.getByRole<HTMLButtonElement>('button', { name: new RegExp(`^(Today, )?${LABEL.format(date)}(, selected)?$`) });

function gridcell(date: Date): HTMLElement {
	const cell = dateButton(date).closest<HTMLElement>('[role="gridcell"]');
	if (cell === null) throw new Error('the day button is not inside a grid cell');
	return cell;
}

async function click(...dates: Date[]): Promise<void> {
	for (const date of dates) {
		fireEvent.click(dateButton(date));
		await Promise.resolve();
	}
}

async function shownSelected(date: Date): Promise<void> {
	await vi.waitFor(() => expect(gridcell(date)).toHaveAttribute('aria-selected', 'true'));
}

async function shownUnselected(date: Date): Promise<void> {
	await vi.waitFor(() => expect(gridcell(date)).not.toHaveAttribute('aria-selected', 'true'));
}

describe('HlmCalendar (react-day-picker range examples)', () => {
	describe('ControlledSelection', () => {
		const rangeStart = new Date(2024, 8, 1);
		const rangeMiddle = new Date(2024, 8, 2);
		const rangeEndBeforeReset = new Date(2024, 8, 3);
		const rangeEnd = new Date(2024, 8, 4);
		const resetDay = new Date(2024, 8, 5);
		const unselectedDay = new Date(2024, 8, 6);
		const ranged = async (...more: Date[]): Promise<void> => {
			await render(`<hlm-calendar mode="range" resetOnSelect [today]="today" />`, {
				imports,
				componentProperties: { today: new Date(2024, 8, 17) },
			});
			await click(rangeStart, rangeEnd, ...more);
			await shownSelected(more.at(-1) ?? rangeEnd);
		};

		describe('when a range is selected', () => {
			it('the first day appears selected [rdp-426]', async () => {
				await ranged();
				await shownSelected(rangeStart);
			});

			it('a middle day appears selected [rdp-427]', async () => {
				await ranged();
				await shownSelected(rangeMiddle);
			});

			it('the day before the range end appears selected [rdp-428]', async () => {
				await ranged();
				await shownSelected(rangeEndBeforeReset);
			});

			it('the last day appears selected [rdp-429]', async () => {
				await ranged();
				await shownSelected(rangeEnd);
			});

			it('the following day does not appear selected [rdp-430]', async () => {
				await ranged();
				await shownUnselected(resetDay);
				expect(screen.getAllByRole('gridcell', { selected: true })).toHaveLength(4);
			});
		});

		describe('when a third date is clicked', () => {
			it('the original first day does not appear selected [rdp-432]', async () => {
				await ranged(resetDay);
				await shownUnselected(rangeStart);
			});

			it('the original middle day does not appear selected [rdp-433]', async () => {
				await ranged(resetDay);
				await shownUnselected(rangeMiddle);
			});

			it('the day before the original range end does not appear selected [rdp-434]', async () => {
				await ranged(resetDay);
				await shownUnselected(rangeEndBeforeReset);
			});

			it('the original last day does not appear selected [rdp-435]', async () => {
				await ranged(resetDay);
				await shownUnselected(rangeEnd);
			});

			it('the reset day appears selected [rdp-436]', async () => {
				await ranged(resetDay);
				await shownSelected(resetDay);
				expect(screen.getAllByRole('gridcell', { selected: true })).toHaveLength(1);
			});

			it('the following day does not appear selected [rdp-437]', async () => {
				await ranged(resetDay);
				await shownUnselected(unselectedDay);
			});
		});
	});

	describe('Range: when a day in the range is clicked', () => {
		const days = [15, 16, 17, 18, 19].map((day) => new Date(2020, 5, day));
		const [first, second, day, fourth, last] = days as [Date, Date, Date, Date, Date];
		const selected = (): HTMLElement[] => screen.queryAllByRole('gridcell', { selected: true });
		const pressed = async (times: number): Promise<void> => {
			await render(
				`<hlm-calendar
					mode="range"
					[defaultFocusedDate]="first"
					[defaultValue]="range"
				/>`,
				{ imports, componentProperties: { first, range: { start: first, end: last } } },
			);
			expect(selected()).toHaveLength(5);
			const left = [3, 1, 0];
			for (let time = 0; time < times; time++) {
				await click(day);
				await vi.waitFor(() => expect(selected()).toHaveLength(left[time] ?? -1));
			}
		};

		it.each([first, second, day])('%s should be selected [rdp-601]', async (kept) => {
			await pressed(1);
			await shownSelected(kept);
		});

		it.each([fourth, last])('%s should not be selected [rdp-602]', async (dropped) => {
			await pressed(1);
			await shownUnselected(dropped);
		});

		it('only one day should be selected when the day is clicked again [rdp-604]', async () => {
			await pressed(2);
			expect(selected()).toHaveLength(1);
		});

		it('only a day in the range should be selected when the day is clicked again [rdp-605]', async () => {
			await pressed(2);
			await shownSelected(day);
		});

		it('no day should be selected when it is clicked a third time [rdp-606]', async () => {
			await pressed(3);
			expect(selected()).toHaveLength(0);
		});
	});

	describe('DisabledSelectedDate', () => {
		const today = new Date(2025, 2, 8);
		const selectedDays = [today, new Date(2025, 2, 9), new Date(2025, 2, 10), new Date(2025, 2, 11)];
		const disabled = (): Promise<unknown> =>
			render(`<hlm-calendar mode="range" disabled [today]="today" [defaultValue]="range" />`, {
				imports,
				componentProperties: { today, range: { start: today, end: new Date(2025, 2, 11) } },
			});

		it.each(selectedDays)('renders %s with the selected modifier [rdp-458]', async (day) => {
			await disabled();
			expect(dateButton(day)).toBeDisabled();
			expect(gridcell(day)).toHaveAttribute('aria-selected', 'true');
		});

		it.each([new Date(2025, 2, 7), new Date(2025, 2, 12)])(
			'does not render %s with the selected modifier [rdp-460]',
			async (day) => {
				await disabled();
				expect(dateButton(day)).toBeDisabled();
				expect(gridcell(day)).not.toHaveAttribute('aria-selected', 'true');
			},
		);
	});
});
