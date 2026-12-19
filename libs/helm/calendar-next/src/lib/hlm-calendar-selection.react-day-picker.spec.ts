import { fireEvent, render, screen } from '@testing-library/angular';
import { HlmCalendarImports } from '../index';

const imports = [...HlmCalendarImports];
const LABEL = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });

interface Range {
	readonly start: Date | null;
	readonly end: Date | null;
}

const dateButton = (date: Date): HTMLButtonElement =>
	screen.getByRole<HTMLButtonElement>('button', { name: LABEL.format(date) });

function gridcell(date: Date): HTMLElement {
	const cell = dateButton(date).closest<HTMLElement>('[role="gridcell"]');
	if (cell === null) throw new Error('the day button is not inside a grid cell');
	return cell;
}

const addDays = (date: Date, days: number): Date =>
	new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

const iso = (date: Date | null | undefined): string =>
	date === null || date === undefined
		? ''
		: [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join(
				'-',
			);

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

describe('HlmCalendar (react-day-picker selection examples)', () => {
	const day1 = new Date(2021, 10, 1);
	const day2 = new Date(2021, 10, 2);
	const multiple = (): Promise<unknown> =>
		render(`<hlm-calendar mode="multiple" [today]="today" />`, {
			imports,
			componentProperties: { today: new Date(2021, 10, 25) },
		});

	describe('CustomMultiple', () => {
		it('should appear as selected [rdp-443]', async () => {
			await multiple();
			await shownUnselected(day1);
			await click(day1);
			await shownSelected(day1);
		});

		it('the first day should appear as selected [rdp-445]', async () => {
			await multiple();
			await click(day1, day2);
			await shownSelected(day2);
			await shownSelected(day1);
		});

		it('the second day should appear as selected [rdp-446]', async () => {
			await multiple();
			await click(day1, day2);
			await shownSelected(day2);
			expect(screen.getAllByRole('gridcell', { selected: true })).toHaveLength(2);
		});
	});

	describe('Multiple', () => {
		it('should appear as selected [rdp-567]', async () => {
			await multiple();
			await click(day1);
			await shownSelected(day1);
			expect(screen.getAllByRole('gridcell', { selected: true })).toHaveLength(1);
		});

		it('should appear as not selected [rdp-568]', async () => {
			await multiple();
			await click(day1);
			await shownSelected(day1);
			await click(day1);
			await shownUnselected(day1);
		});

		it('the first day should appear as selected [rdp-569]', async () => {
			await multiple();
			await click(day1, day2);
			await shownSelected(day1);
		});

		it('the second day should appear as selected [rdp-570]', async () => {
			await multiple();
			await click(day1, day2);
			await shownSelected(day2);
		});
	});

	describe('MultipleMinMax', () => {
		const today = new Date(2021, 10, 10);
		const days = [addDays(today, 1), addDays(today, 2), addDays(today, 3), addDays(today, 4)] as const;
		const bounded = (): Promise<unknown> =>
			render(
				`<hlm-calendar mode="multiple" minSelected="2" maxSelected="5" [today]="today" [defaultValue]="selected" />`,
				{ imports, componentProperties: { today, selected: [today, addDays(today, 1)] } },
			);

		it('should appear as selected [rdp-571]', async () => {
			await bounded();
			await click(days[0]);
			await shownSelected(days[0]);
			expect(screen.getAllByRole('gridcell', { selected: true })).toHaveLength(2);
		});

		it('the first day should appear as selected [rdp-572]', async () => {
			await bounded();
			await click(days[0], days[1]);
			await shownSelected(days[1]);
			await shownSelected(days[0]);
		});

		it('the second day should appear as selected [rdp-573]', async () => {
			await bounded();
			await click(days[0], days[1]);
			await shownSelected(days[1]);
			expect(screen.getAllByRole('gridcell', { selected: true })).toHaveLength(3);
		});

		it('the first day should still appear as selected [rdp-574]', async () => {
			await bounded();
			await click(days[0], days[1]);
			await shownSelected(days[1]);
			await click(days[1]);
			await shownUnselected(days[1]);
			await shownSelected(days[0]);
		});

		it.each(days)('the %s day should appear as selected [rdp-576]', async (day) => {
			await bounded();
			await click(...days);
			await shownSelected(days[3]);
			await shownSelected(day);
			expect(screen.getAllByRole('gridcell', { selected: true })).toHaveLength(5);
		});

		it('the sixth day should not appear as selected [rdp-577]', async () => {
			const day6 = addDays(today, 5);
			await bounded();
			await click(...days);
			await shownSelected(days[3]);
			await shownUnselected(day6);
			expect(screen.getAllByRole('gridcell', { selected: true })).toHaveLength(5);
		});
	});

	describe('RangeResetSelection', () => {
		const today = new Date(2022, 8, 12);
		const reset = async () => {
			const selected = vi.fn<(range: Range) => void>();
			await render(`<hlm-calendar mode="range" [today]="today" (valueChange)="selected($event)" />`, {
				imports,
				componentProperties: { today, selected },
			});
			const last = (): Range | undefined => selected.mock.calls.at(-1)?.[0];
			return { from: (): string => iso(last()?.start), to: (): string => iso(last()?.end), selected };
		};

		describe('when selecting the same day range', () => {
			it('sets the from date [rdp-610]', async () => {
				const { from } = await reset();
				await click(today);
				expect(from()).toEqual('2022-09-12');
			});

			it('leaves the to date empty [rdp-611]', async () => {
				const { to, selected } = await reset();
				await click(today);
				expect(selected).toHaveBeenCalledTimes(1);
				expect(to()).toEqual('');
			});

			it('keeps the from date [rdp-612]', async () => {
				const { from } = await reset();
				await click(today, today);
				expect(from()).toEqual('2022-09-12');
			});

			it('sets the to date [rdp-613]', async () => {
				const { to } = await reset();
				await click(today, today);
				expect(to()).toEqual('2022-09-12');
			});
		});

		describe('when starting a range from an existing range', () => {
			it('keeps the first selected day as the from date [rdp-614]', async () => {
				const { from } = await reset();
				await click(today, addDays(today, 1));
				expect(from()).toEqual('2022-09-12');
			});

			it('sets the second selected day as the to date [rdp-615]', async () => {
				const { to } = await reset();
				await click(today, addDays(today, 1));
				expect(to()).toEqual('2022-09-13');
			});

			it('starts a new range from the later day [rdp-616]', async () => {
				const { from } = await reset();
				await click(today, addDays(today, 1), addDays(today, 4));
				expect(from()).toEqual('2022-09-16');
			});

			it('clears the to date [rdp-617]', async () => {
				const { to, selected } = await reset();
				await click(today, addDays(today, 1), addDays(today, 4));
				expect(selected).toHaveBeenCalledTimes(3);
				expect(to()).toEqual('');
			});

			it('sets the original first day as the from date [rdp-618]', async () => {
				const { from } = await reset();
				await click(today, addDays(today, 1), addDays(today, 4), today);
				expect(from()).toEqual('2022-09-12');
			});

			it('sets the later day as the to date [rdp-619]', async () => {
				const { to } = await reset();
				await click(today, addDays(today, 1), addDays(today, 4), today);
				expect(to()).toEqual('2022-09-16');
			});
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
