import { render, screen } from '@testing-library/angular';
import { userEvent } from 'vitest/browser';
import { HlmCalendarImports } from '../index';

const imports = [...HlmCalendarImports];
const date = new Date(2022, 10, 21);

const weekday = (name: string): HTMLElement => {
	const found = document.querySelector<HTMLElement>(`th[abbr="${name}"]`);
	if (found === null) throw new Error(`no weekday ${name}`);
	return found;
};
const localized = (locale: string, weekdayFormat = 'two-letters'): Promise<unknown> =>
	render(`<hlm-calendar [locale]="locale" [weekdayFormat]="weekdayFormat" [defaultFocusedDate]="date" />`, {
		imports,
		componentProperties: { date, locale, weekdayFormat },
	});

describe('HlmCalendar (react-day-picker formatters and labels with a locale)', () => {
	it('places the year before the month when required [rdp-69]', async () => {
		await localized('ja');
		expect(screen.getByText('2022年11月')).toBeInTheDocument();
	});

	it('should format using the locale [rdp-77]', async () => {
		await localized('es');
		expect(weekday('lunes').textContent?.trim()).toEqual('lu');
	});

	it('should return the localized label [rdp-196]', async () => {
		await localized('es');
		const day = screen.getByRole<HTMLButtonElement>('button', { name: 'lunes, 21 de noviembre de 2022' });
		expect(day.textContent?.trim()).toEqual('21');
	});

	it('returns year-first labels when required [rdp-198]', async () => {
		await localized('ja');
		expect(screen.getByRole('grid')).toHaveAccessibleName('2022年11月');
	});

	it('should format using the locale [rdp-209]', async () => {
		await localized('es');
		expect(weekday('lunes')).toBeInTheDocument();
		expect(document.querySelectorAll('th[abbr="Monday"]')).toHaveLength(0);
	});
});

describe('HlmCalendar (react-day-picker DayPicker lang)', () => {
	const calendar = (): HTMLElement => {
		const found = document.querySelector<HTMLElement>('hlm-calendar');
		if (found === null) throw new Error('no calendar');
		return found;
	};

	it('sets the default locale code when lang is not provided [rdp-15]', async () => {
		await render(`<hlm-calendar />`, { imports });
		expect(calendar()).toHaveAttribute('lang', 'en-US');
	});

	it('uses the locale code when locale is provided [rdp-16]', async () => {
		await render(`<hlm-calendar locale="ja" />`, { imports });
		expect(calendar()).toHaveAttribute('lang', 'ja');
	});

	it('prefers lang over locale code when both are provided [rdp-17]', async () => {
		await render(`<hlm-calendar locale="ja" lang="ar" />`, { imports });
		expect(calendar()).toHaveAttribute('lang', 'ar');
		expect(screen.getByRole('grid').getAttribute('aria-labelledby')).not.toBeNull();
		expect(screen.getByText(/年/)).toBeInTheDocument();
	});
});

describe('HlmCalendar (react-day-picker am-ET locale)', () => {
	const january = new Date(2022, 0, 2);

	it('localizes month names via Intl [rdp-775]', async () => {
		await render(`<hlm-calendar locale="am-ET" [defaultFocusedDate]="date" />`, {
			imports,
			componentProperties: { date: january },
		});
		expect(screen.getByRole('grid').getAttribute('aria-labelledby')).not.toBeNull();
		const caption = document.getElementById(screen.getByRole('grid').getAttribute('aria-labelledby') ?? '');
		expect(caption?.textContent?.trim().split(' ')[0]).toBe('ጃንዋሪ');
	});

	it('localizes weekday names via Intl [rdp-776]', async () => {
		await render(`<hlm-calendar locale="am-ET" weekdayFormat="short" [defaultFocusedDate]="date" />`, {
			imports,
			componentProperties: { date: january },
		});
		expect(document.querySelector('thead th')?.textContent?.trim()).toBe('እሑድ');
	});
});

describe('HlmCalendar (react-day-picker examples: Disabled)', () => {
	const today = new Date(2022, 5, 10);
	const shown = async (): Promise<void> => {
		await render(`<hlm-calendar disableNavigation [today]="today" />`, { imports, componentProperties: { today } });
	};
	const dayOf = (day: number): HTMLButtonElement =>
		screen.getByRole<HTMLButtonElement>('button', {
			name: new RegExp(
				`^(Today, )?${new Intl.DateTimeFormat('en-US', { dateStyle: 'full' }).format(new Date(2022, 5, day))}(, selected)?$`,
			),
		});

	it('should not display the previous button: like upstream, it shows a blocked one [rdp-455]', async () => {
		await shown();
		const previous = screen.getByRole('button', { name: 'Go to the previous month' });
		expect(previous).toHaveAttribute('aria-disabled', 'true');
		expect(previous).toHaveAttribute('tabindex', '-1');
	});

	describe('when the first day is focused', () => {
		it('should still display the same month [rdp-456]', async () => {
			await shown();
			dayOf(1).focus();
			await userEvent.keyboard('{ArrowLeft}');
			expect(screen.getByRole('grid')).toHaveAccessibleName('June 2022');
			expect(document.activeElement).toBe(dayOf(1));
		});
	});

	describe('when the last day is focused', () => {
		it('should still display the same month [rdp-457]', async () => {
			await shown();
			dayOf(30).focus();
			await userEvent.keyboard('{ArrowRight}');
			expect(screen.getByRole('grid')).toHaveAccessibleName('June 2022');
			expect(document.activeElement).toBe(dayOf(30));
		});
	});
});

describe('HlmCalendar (react-day-picker examples: MultipleMonthsPaged)', () => {
	const today = new Date(2021, 10, 25);
	const previous = async (): Promise<HTMLElement[]> => {
		await render(`<hlm-calendar [numberOfMonths]="2" pagedNavigation [today]="today" />`, {
			imports,
			componentProperties: { today },
		});
		await userEvent.click(screen.getByRole('button', { name: 'Go to the previous month' }));
		return screen.getAllByRole('grid');
	};

	describe('when the previous month button is clicked', () => {
		it('the first month should be September [rdp-586]', async () => {
			expect((await previous())[0]).toHaveAccessibleName('September 2021');
		});

		it('the last month should be October [rdp-587]', async () => {
			expect((await previous())[1]).toHaveAccessibleName('October 2021');
		});
	});
});

describe('HlmCalendar (react-day-picker examples: MultipleMonthsWithEndMonth)', () => {
	it('should display three months [rdp-588]', async () => {
		const today = new Date(2025, 6, 1);
		await render(`<hlm-calendar [numberOfMonths]="3" [endMonth]="today" [pagedNavigation]="false" [today]="today" />`, {
			imports,
			componentProperties: { today },
		});
		expect(screen.getAllByRole('grid')).toHaveLength(3);
		for (const name of ['May 2025', 'June 2025', 'July 2025']) {
			expect(screen.getByRole('grid', { name })).toBeInTheDocument();
		}
	});
});

describe('HlmCalendar (react-day-picker examples: Range)', () => {
	const defaultMonth = new Date(2020, 5, 15);
	const days = [0, 1, 2, 3, 4].map((offset) => new Date(2020, 5, 15 + offset));
	const gridcell = (day: Date): HTMLElement => {
		const button = screen.getByRole('button', {
			name: new RegExp(
				`^(Today, )?${new Intl.DateTimeFormat('en-US', { dateStyle: 'full' }).format(day)}(, selected)?$`,
			),
		});
		const cell = button.closest<HTMLElement>('[role="gridcell"]');
		if (cell === null) throw new Error('the day button is not inside a grid cell');
		return cell;
	};

	it.each(days)('%s should be selected [rdp-600]', async (day) => {
		await render(`<hlm-calendar mode="range" [defaultFocusedDate]="defaultMonth" [defaultValue]="range" />`, {
			imports,
			componentProperties: { defaultMonth, range: { start: days[0], end: days[4] } },
		});
		expect(gridcell(day)).toHaveAttribute('aria-selected', 'true');
	});

	type Range = { start: Date | undefined; end: Date | undefined } | null;
	const shownWith = (range: Range): { defaultMonth: Date; range: Range } => ({ defaultMonth, range });

	describe('when a day in the range is clicked: when the reset button is clicked', () => {
		it('no day should be selected [rdp-603]', async () => {
			const view = await render(
				`<hlm-calendar mode="range" [defaultFocusedDate]="defaultMonth" [value]="range" (valueChange)="range = $event" />`,
				{ imports, componentProperties: shownWith({ start: days[0], end: days[4] }) },
			);
			const selected = (): Element[] =>
				Array.from(document.querySelectorAll('[role="gridcell"][aria-selected="true"]'));
			expect(selected()).toHaveLength(5);
			await userEvent.click(gridcell(days[2] ?? defaultMonth).querySelector('button') ?? document.body);
			await view.rerender({ componentProperties: shownWith(null) });
			expect(selected()).toHaveLength(0);
		});
	});
});
