import { render, screen } from '@testing-library/angular';
import { HlmCalendarImports } from '../index';

const imports = [...HlmCalendarImports];
const LABEL = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
const sameDay = (a: Date, b: Date): boolean => a.toDateString() === b.toDateString();
const oneOf =
	(days: readonly Date[]) =>
	(date: Date): boolean =>
		days.some((day) => sameDay(day, date));

function gridcell(date: Date): HTMLElement {
	const cell = screen
		.getByRole('button', { name: new RegExp(`^(Today, )?${LABEL.format(date)}(, selected)?$`) })
		.closest<HTMLElement>('[role="gridcell"]');
	if (cell === null) throw new Error('the day button is not inside a grid cell');
	return cell;
}

describe('HlmCalendar (react-day-picker modifier examples)', () => {
	describe('ModifiersClassnames', () => {
		const days = [new Date(2021, 5, 8), new Date(2021, 5, 9), new Date(2021, 5, 11)];

		it.each(days)("the day %s should have the 'my-booked-class' class [rdp-557]", async (day) => {
			await render(
				`<hlm-calendar [defaultFocusedDate]="month" [modifiers]="modifiers" [modifiersClassNames]="classNames" />`,
				{
					imports,
					componentProperties: {
						month: days[0],
						modifiers: { booked: days },
						classNames: { booked: 'my-booked-class' },
					},
				},
			);
			expect(gridcell(day)).toHaveClass('my-booked-class');
			expect(gridcell(day)).toHaveAttribute('data-modifiers', 'booked');
			expect(gridcell(new Date(2021, 5, 10))).not.toHaveClass('my-booked-class');
		});
	});

	describe('ModifiersCustom', () => {
		const from = new Date(2024, 5, 15);
		const to = new Date(2024, 5, 20);
		const single = [new Date(2024, 5, 8), new Date(2024, 5, 9), new Date(2024, 5, 10)];
		const booked = [...single, { from, to }];
		const setup = async (): Promise<void> => {
			await render(
				`<hlm-calendar [defaultFocusedDate]="month" [modifiers]="modifiers" [modifiersClassNames]="classNames" />`,
				{
					imports,
					componentProperties: {
						month: new Date(2024, 5),
						modifiers: { booked },
						classNames: { booked: 'booked' },
					},
				},
			);
		};

		it.each([...single, new Date(2024, 5, 17)])('%s should have the booked style [rdp-558]', async (day) => {
			await setup();
			expect(gridcell(day)).toHaveClass('booked');
		});

		it.each([new Date(2024, 5, 1)])('%s should have the booked style [rdp-559]', async (day) => {
			await setup();
			expect(gridcell(day)).not.toHaveClass('booked');
		});
	});

	describe('ModifiersHidden', () => {
		const days = [new Date(2022, 5, 10), new Date(2022, 5, 20), new Date(2022, 5, 11)];

		it.each(days)('the day %s should be hidden [rdp-561]', async (day) => {
			const { container } = await render(`<hlm-calendar [defaultFocusedDate]="month" [dateHidden]="hidden" />`, {
				imports,
				componentProperties: { month: new Date(2022, 5, 12), hidden: oneOf(days) },
			});
			expect(
				screen.queryByRole('button', { name: new RegExp(`^(Today, )?${LABEL.format(day)}(, selected)?$`) }),
			).not.toBeInTheDocument();
			const hidden = Array.from(container.querySelectorAll<HTMLElement>('[role="gridcell"][data-hidden]'));
			expect(hidden).toHaveLength(3);
			expect(hidden.every((cell) => cell.childElementCount === 0)).toBe(true);
			expect(hidden.every((cell) => cell.classList.contains('data-hidden:invisible'))).toBe(true);
		});
	});
});

describe('HlmCalendar (days outside the shown months)', () => {
	it('hides the outside days when showOutsideDays is false', async () => {
		const { container } = await render(`<hlm-calendar [defaultFocusedDate]="month" [showOutsideDays]="false" />`, {
			imports,
			componentProperties: { month: new Date(2022, 5, 12) },
		});
		expect(container.querySelectorAll('[role="gridcell"]')).toHaveLength(35);
		expect(container.querySelectorAll('[role="gridcell"] button')).toHaveLength(30);
	});

	it('shows the months up to endMonth and starts every week on Monday with ISOWeek', async () => {
		await render(
			`<hlm-calendar [defaultFocusedDate]="month" numberOfMonths="3" [startMonth]="start" [endMonth]="end" ISOWeek />`,
			{
				imports,
				componentProperties: { month: new Date(2022, 5, 12), start: new Date(2022, 5, 1), end: new Date(2022, 6, 4) },
			},
		);
		expect(screen.getAllByRole('grid').map((grid) => grid.getAttribute('aria-labelledby'))).toHaveLength(2);
		expect(screen.getByRole('grid', { name: 'July 2022' })).toBeInTheDocument();
		expect(screen.getAllByRole('columnheader')[0]).toHaveAttribute('abbr', 'Monday');
	});
});
