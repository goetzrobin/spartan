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
		const select = screen.getByRole<HTMLSelectElement>('combobox', { name: 'Choose the year' });
		expect(select.selectedOptions[0]?.textContent?.trim()).toEqual('2022');
		expect(select.value).toEqual('2022');
	});
});

describe('HlmCalendar (react-day-picker getFormatters)', () => {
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
		expect(screen.getByRole('combobox', { name: 'Choose the year' })).toBeInTheDocument();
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
			const select = screen.getByRole<HTMLSelectElement>('combobox', { name: 'Choose the year' });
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
		expect(day('Sunday, October 1, 2023').closest('td')).toHaveAttribute('aria-selected', 'true');
		fireEvent.click(day('Monday, October 2, 2023'));
		await vi.waitFor(() =>
			expect(day('Monday, October 2, 2023').closest('td')).toHaveAttribute('aria-selected', 'true'),
		);
		expect(day('Sunday, October 1, 2023').closest('td')).not.toHaveAttribute('aria-selected', 'true');
	});
});
