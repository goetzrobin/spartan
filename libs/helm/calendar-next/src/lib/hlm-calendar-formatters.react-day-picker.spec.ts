import { BrnNativeDateAdapter } from '@spartan-ng/brain/date-time';
import { fireEvent, render, screen } from '@testing-library/angular';
import { HlmCalendarImports, provideHlmCalendarConfig } from '../index';

const imports = [...HlmCalendarImports];
const date = new Date(2022, 10, 21);

const weekday = (name: string): HTMLElement => {
	const found = document.querySelector<HTMLElement>(`th[abbr="${name}"]`);
	if (found === null) throw new Error(`no weekday ${name}`);
	return found;
};
const day = (label: string): HTMLButtonElement => screen.getByRole<HTMLButtonElement>('button', { name: label });

describe('HlmCalendar (react-day-picker formatters)', () => {
	it('should return the formatted caption [rdp-66]', async () => {
		await render(`<hlm-calendar [defaultFocusedDate]="date" />`, { imports, componentProperties: { date } });
		expect(screen.getByRole('grid')).toHaveAccessibleName('November 2022');
		expect(screen.getByText('November 2022')).toBeInTheDocument();
	});

	it('should return the formatted day [rdp-70]', async () => {
		await render(`<hlm-calendar [defaultFocusedDate]="date" />`, { imports, componentProperties: { date } });
		expect(day('Monday, November 21, 2022').textContent?.trim()).toEqual('21');
	});

	it('should return the formatted weekday name [rdp-76]', async () => {
		await render(`<hlm-calendar [defaultFocusedDate]="date" />`, { imports, componentProperties: { date } });
		expect(weekday('Monday').textContent?.trim()).toEqual('Mo');
	});

	it('should return the formatted weekday name [rdp-78]', async () => {
		await render(`<hlm-calendar captionLayout="dropdown" [defaultFocusedDate]="year" [today]="year" />`, {
			imports,
			componentProperties: { year: new Date(2022, 0) },
		});
		const select = screen.getByRole<HTMLSelectElement>('combobox', { name: 'Choose the Year' });
		expect(select.selectedOptions[0]?.textContent?.trim()).toEqual('2022');
		expect(select.value).toEqual('2022');
	});
});

describe('HlmCalendar (react-day-picker getFormatters)', () => {
	it('returns default formatters when custom formatters are not provided [rdp-125]', async () => {
		await render(`<hlm-calendar captionLayout="dropdown" [defaultFocusedDate]="date" [today]="date" />`, {
			imports,
			componentProperties: { date },
		});
		expect(screen.getByRole('grid')).toHaveAccessibleName('November 2022');
		expect(weekday('Monday').textContent?.trim()).toEqual('Mo');
		expect(day('Today, Monday, November 21, 2022').textContent?.trim()).toEqual('21');
		const month = screen.getByRole<HTMLSelectElement>('combobox', { name: 'Choose the Month' });
		expect(month.selectedOptions[0]?.textContent?.trim()).toEqual('Nov');
		const year = screen.getByRole<HTMLSelectElement>('combobox', { name: 'Choose the Year' });
		expect(year.selectedOptions[0]?.textContent?.trim()).toEqual('2022');
	});

	it('merges custom formatters with default formatters [rdp-126]', async () => {
		await render(`<hlm-calendar [defaultFocusedDate]="date" />`, {
			imports,
			providers: [provideHlmCalendarConfig({ weekdayFormat: 'short' })],
			componentProperties: { date },
		});
		expect(weekday('Monday').textContent?.trim()).toEqual('Mon');
		expect(screen.getByRole('grid')).toHaveAccessibleName('November 2022');
		expect(day('Monday, November 21, 2022').textContent?.trim()).toEqual('21');
	});
});

describe('HlmCalendar (react-day-picker labels)', () => {
	const shown = (): Promise<unknown> =>
		render(`<hlm-calendar [defaultFocusedDate]="date" />`, { imports, componentProperties: { date } });

	it('return the label [rdp-197]', async () => {
		await shown();
		expect(screen.getByRole('grid')).toHaveAccessibleName('November 2022');
	});

	it('returns the default label when no locale translation is provided [rdp-202]', async () => {
		await shown();
		expect(document.querySelector('[brnCalendarNextMonth]')).toHaveAccessibleName('Go to the next month');
	});

	it('names the landmark of the previous and next buttons', async () => {
		await shown();
		expect(screen.getByRole('navigation')).toHaveAccessibleName('Navigation bar');
	});

	it('names that landmark with the label of the labels input', async () => {
		await render(`<hlm-calendar [labels]="labels" />`, {
			imports,
			componentProperties: { labels: { navLabel: 'Months' } },
		});
		expect(screen.getByRole('navigation', { name: 'Months' })).toBeInTheDocument();
	});

	it('should return the label [rdp-205]', async () => {
		await shown();
		expect(document.querySelector('[brnCalendarPreviousMonth]')).toHaveAccessibleName('Go to the previous month');
	});

	it('should return the formatted weekday name [rdp-208]', async () => {
		await shown();
		expect(screen.getAllByRole('columnheader')[1]).toHaveAttribute('abbr', 'Monday');
	});
});

describe('HlmCalendar (react-day-picker DayPicker props)', () => {
	it('apply classnames and style according to props [rdp-3]', async () => {
		await render(
			`<hlm-calendar data-testid="day-picker" class="custom-class" numberOfMonths="2" style="color: red" />`,
			{ imports },
		);
		const dayPicker = screen.getByTestId('day-picker');
		expect(dayPicker).toHaveClass('spartan-calendar');
		expect(dayPicker).toHaveClass('custom-class');
		expect(getComputedStyle(dayPicker).color).toEqual('rgb(255, 0, 0)');
	});
});

describe('HlmCalendar (react-day-picker labelMonthDropdown and labelYearDropdown)', () => {
	it('should return the label [rdp-200]', async () => {
		await render(`<hlm-calendar captionLayout="dropdown" />`, { imports });
		expect(document.querySelector('select[brnCalendarMonthSelect]')).toHaveAttribute('aria-label', 'Choose the Month');
	});

	it('should return the label [rdp-210]', async () => {
		await render(`<hlm-calendar captionLayout="dropdown" />`, { imports });
		expect(document.querySelector('select[brnCalendarYearSelect]')).toHaveAttribute('aria-label', 'Choose the Year');
	});
});

describe('HlmCalendar (react-day-picker getLabels)', () => {
	const japanese = provideHlmCalendarConfig({ locale: 'ja-JP', nextMonthLabel: '来月を表示' });

	it('custom labels override locale labels [rdp-136]', async () => {
		await render(`<hlm-calendar [labels]="labels" />`, {
			imports,
			providers: [japanese],
			componentProperties: { labels: { nextMonthLabel: 'custom-next' } },
		});
		expect(screen.getByRole('button', { name: 'custom-next' })).toHaveAttribute('brnCalendarNextMonth');
		expect(screen.queryByRole('button', { name: '来月を表示' })).toBeNull();
	});

	it('falls back to defaults when locale does not define a label [rdp-137]', async () => {
		await render(`<hlm-calendar captionLayout="dropdown" />`, { imports, providers: [japanese] });
		expect(screen.getByRole('button', { name: '来月を表示' })).toHaveAttribute('brnCalendarNextMonth');
		expect(screen.getByRole('button', { name: 'Go to the previous month' })).toHaveAttribute(
			'brnCalendarPreviousMonth',
		);
		expect(screen.getByRole('combobox', { name: 'Choose the Year' })).toBeInTheDocument();
	});
});

describe('HlmCalendar (react-day-picker getNavMonths)', () => {
	const today = new Date(2024, 4, 3);

	it.each(['dropdown', 'dropdown-years'] as const)(
		'"startMonth" should be 100 years ago when "captionLayout" is "%s" [rdp-156]',
		async (captionLayout) => {
			await render(`<hlm-calendar [captionLayout]="captionLayout" [today]="today" />`, {
				imports,
				componentProperties: { captionLayout, today },
			});
			const select = screen.getByRole<HTMLSelectElement>('combobox', { name: 'Choose the Year' });
			expect(select.options[0]?.value).toEqual(String(today.getFullYear() - 100));
		},
	);
});

describe('HlmCalendar (react-day-picker useSingle)', () => {
	it('uses the internally selected value when onSelect is not provided [rdp-226]', async () => {
		await render(`<hlm-calendar mode="single" [defaultValue]="initial" />`, {
			imports,
			componentProperties: { initial: new Date(2023, 9, 1) },
		});
		expect(day('Sunday, October 1, 2023, selected').closest('td')).toHaveAttribute('aria-selected', 'true');
		fireEvent.click(day('Monday, October 2, 2023'));
		await vi.waitFor(() =>
			expect(day('Monday, October 2, 2023, selected').closest('td')).toHaveAttribute('aria-selected', 'true'),
		);
		expect(day('Sunday, October 1, 2023').closest('td')).not.toHaveAttribute('aria-selected', 'true');
	});
});

describe('HlmCalendar (react-day-picker DayPicker formatters and labels)', () => {
	it('passes Date values and DateLib options to custom formatters and labels [rdp-25]', async () => {
		const formatterDates: unknown[] = [];
		const formatterOptions: unknown[] = [];
		const formatterDateLibs: unknown[] = [];
		const labelDates: unknown[] = [];
		const labelOptions: unknown[] = [];
		const labelDateLibs: unknown[] = [];
		const formatters = {
			formatCaption: (month: Date, options: unknown, dates: BrnNativeDateAdapter) => {
				formatterDates.push(month);
				formatterOptions.push(options);
				formatterDateLibs.push(dates);
				return `caption ${dates.getYear(month)}/${dates.getMonth(month) + 1}`;
			},
			formatDay: (day: Date, options: unknown, dates: BrnNativeDateAdapter) => {
				formatterDates.push(day);
				formatterOptions.push(options);
				formatterDateLibs.push(dates);
				return `d${dates.getDate(day)}`;
			},
		};
		const labels = {
			labelGrid: (month: Date, options: unknown, dates: BrnNativeDateAdapter) => {
				labelDates.push(month);
				labelOptions.push(options);
				labelDateLibs.push(dates);
				return `grid ${dates.getYear(month)}/${dates.getMonth(month) + 1}`;
			},
			labelDayButton: (day: Date, _modifiers: unknown, options: unknown, dates: BrnNativeDateAdapter) => {
				labelDates.push(day);
				labelOptions.push(options);
				labelDateLibs.push(dates);
				return `day ${dates.getYear(day)}/${dates.getMonth(day) + 1}/${dates.getDate(day)}`;
			},
		};
		await render(`<hlm-calendar mode="single" [month]="month" [formatters]="formatters" [labels]="labels" />`, {
			imports,
			componentProperties: { month: new Date(2024, 0, 1), formatters, labels },
		});

		expect(formatterDates.length).toBeGreaterThan(0);
		expect(formatterDates.every((value) => value instanceof Date)).toBe(true);
		expect(
			formatterOptions.every((options) => typeof options === 'object' && options !== null && 'locale' in options),
		).toBe(true);
		expect(formatterDateLibs.every((dates) => dates instanceof BrnNativeDateAdapter)).toBe(true);
		expect(labelDates.length).toBeGreaterThan(0);
		expect(labelDates.every((value) => value instanceof Date)).toBe(true);
		expect(
			labelOptions.every((options) => typeof options === 'object' && options !== null && 'locale' in options),
		).toBe(true);
		expect(labelDateLibs.every((dates) => dates instanceof BrnNativeDateAdapter)).toBe(true);

		expect(screen.getByRole('grid')).toHaveAccessibleName('grid 2024/1');
		expect(screen.getByText('caption 2024/1')).toBeInTheDocument();
		expect(day('day 2024/1/15').textContent?.trim()).toEqual('d15');
	});

	it('hands the marks of the day to the day label', async () => {
		const labels = {
			labelDayButton: (value: Date, modifiers: { today: boolean; selected: boolean; outside: boolean }) =>
				`${value.getDate()}${modifiers.today ? ' today' : ''}${modifiers.selected ? ' selected' : ''}${modifiers.outside ? ' outside' : ''}`,
		};
		await render(`<hlm-calendar [today]="today" [defaultValue]="value" [labels]="labels" />`, {
			imports,
			componentProperties: { today: new Date(2024, 0, 10), value: new Date(2024, 0, 12), labels },
		});
		expect(day('10 today')).toBeInTheDocument();
		expect(day('12 selected')).toBeInTheDocument();
		expect(day('31 outside')).toBeInTheDocument();
		expect(screen.getByRole('grid')).toHaveAccessibleName('January 2024');
	});

	for (const layout of ['label', 'views', 'dropdown']) {
		it(`names the grid with labelGrid and keeps the caption text: ${layout}`, async () => {
			const labels = { labelGrid: (month: Date) => `Days of ${month.getMonth() + 1}/${month.getFullYear()}` };
			await render(`<hlm-calendar [captionLayout]="layout" [month]="month" [labels]="labels" />`, {
				imports,
				componentProperties: { layout, month: new Date(2024, 0, 1), labels },
			});
			expect(screen.getByRole('grid')).toHaveAccessibleName('Days of 1/2024');
			expect(screen.queryByText('Days of 1/2024')).toHaveClass('sr-only');
		});
	}
});
