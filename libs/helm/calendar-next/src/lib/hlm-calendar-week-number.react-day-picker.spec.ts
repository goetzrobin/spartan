import { render, screen } from '@testing-library/angular';
import { HlmCalendarImports } from '../index';
import {
	hlmCalendarFormatNumber,
	hlmCalendarFormatWeekNumber,
	hlmCalendarLabelWeekNumber,
	hlmCalendarLabelWeekNumberHeader,
	type HlmCalendarNumerals,
} from './hlm-calendar.numerals';

const imports = [...HlmCalendarImports];

const numeralCases: [HlmCalendarNumerals, string][] = [
	['latn', '123'],
	['arab', '١٢٣'],
	['arabext', '۱۲۳'],
	['deva', '१२३'],
	['geez', '123'],
	['beng', '১২৩'],
	['guru', '੧੨੩'],
	['gujr', '૧૨૩'],
	['orya', '୧୨୩'],
	['tamldec', '௧௨௩'],
	['telu', '౧౨౩'],
	['knda', '೧೨೩'],
	['mlym', '൧൨൩'],
	['thai', '๑๒๓'],
	['mymr', '၁၂၃'],
	['khmr', '១២៣'],
	['laoo', '໑໒໓'],
	['tibt', '༡༢༣'],
];

describe('hlmCalendarFormatNumber (react-day-picker DateLib numerals)', () => {
	it.each(numeralCases)('formats numbers using %s digits [rdp-64]', (numerals, expected) => {
		expect(hlmCalendarFormatNumber(123, numerals)).toBe(expected);
	});

	it('leaves the digits as they are when no numbering system is set', () => {
		expect(hlmCalendarFormatNumber(123, undefined)).toBe('123');
		expect(hlmCalendarFormatNumber('١٢٣', undefined)).toBe('١٢٣');
	});
});

describe('hlmCalendarFormatWeekNumber (react-day-picker formatWeekNumber)', () => {
	it('should return the formatted week number [rdp-73]', () => {
		expect(hlmCalendarFormatWeekNumber(10)).toEqual('10');
	});

	it('should return the formatted week number with leading zero [rdp-74]', () => {
		expect(hlmCalendarFormatWeekNumber(1)).toEqual('01');
	});

	it('should format with the provided numeral system [rdp-75]', () => {
		expect(hlmCalendarFormatWeekNumber(1, { numerals: 'arab' })).toEqual('٠١');
	});
});

describe('hlm-calendar week number labels (react-day-picker labels)', () => {
	it('should return the label [rdp-206]', () => {
		expect(hlmCalendarLabelWeekNumber(2)).toEqual('Week 2');
	});

	it('should return the label [rdp-207]', async () => {
		expect(hlmCalendarLabelWeekNumberHeader()).toEqual('Week Number');
		await render(`<hlm-calendar showWeekNumber [today]="today" />`, {
			imports,
			componentProperties: { today: new Date(2021, 10, 25) },
		});
		const header = screen.getByRole('columnheader', { name: 'Week Number' });
		expect(header).toHaveAttribute('aria-label', 'Week Number');
		expect(header).toHaveAttribute('scope', 'col');
		expect(header.querySelector(':scope > :not(.sr-only)')).toBeNull();
	});
});

describe('HlmCalendar (react-day-picker Weeknumber example)', () => {
	it('should display the 45th week number [rdp-671]', async () => {
		await render(`<hlm-calendar showWeekNumber [today]="today" />`, {
			imports,
			componentProperties: { today: new Date(2021, 10, 25) },
		});
		expect(screen.getByRole('rowheader', { name: 'Week 45' })).toBeInTheDocument();
		expect(screen.getAllByRole('rowheader').map((cell) => cell.textContent.trim())).toEqual([
			'45',
			'46',
			'47',
			'48',
			'49',
		]);
	});

	it('shows no week numbers unless asked to', async () => {
		await render(`<hlm-calendar [today]="today" />`, {
			imports,
			componentProperties: { today: new Date(2021, 10, 25) },
		});
		expect(screen.queryAllByRole('rowheader')).toHaveLength(0);
		expect(screen.queryAllByRole('columnheader', { name: 'Week Number' })).toHaveLength(0);
	});

	it('gives the week numbers the shadcn classes and rounds the second cell of a row', async () => {
		await render(`<hlm-calendar showWeekNumber [today]="today" />`, {
			imports,
			componentProperties: { today: new Date(2021, 10, 25) },
		});
		const cell = screen.getByRole('rowheader', { name: 'Week 45' });
		expect(cell.tagName).toBe('TD');
		expect(cell).not.toHaveAttribute('scope');
		expect(cell).toHaveClass('text-muted-foreground', 'text-[0.8rem]', 'select-none');
		expect(cell.firstElementChild).toHaveClass(
			'flex',
			'size-(--cell-size)',
			'items-center',
			'justify-center',
			'text-center',
		);
		expect(screen.getByRole('columnheader', { name: 'Week Number' })).toHaveClass('w-(--cell-size)', 'select-none');
		const day = cell.nextElementSibling;
		expect(day).toHaveClass('[&:nth-child(2)[aria-selected=true]_button]:rounded-s-(--cell-radius)');
		expect(day).not.toHaveClass('[&:first-child[aria-selected=true]_button]:rounded-s-(--cell-radius)');
	});
});

describe('HlmCalendar (react-day-picker WeeknumberCustom example)', () => {
	it('should display the 1st week (even if December) [rdp-672]', async () => {
		await render(
			`<hlm-calendar showWeekNumber [defaultFocusedDate]="month" [labels]="labels" [formatters]="formatters" />`,
			{
				imports,
				componentProperties: {
					month: new Date(2020, 11, 1),
					labels: { labelWeekNumber: (weekNumber: number) => `W${weekNumber}` },
					formatters: { formatWeekNumber: (weekNumber: number) => `W${weekNumber}` },
				},
			},
		);
		expect(screen.getByRole('rowheader', { name: (name) => name === 'W1' })).toBeInTheDocument();
		expect(screen.getByRole('rowheader', { name: 'W1' })).toHaveTextContent('W1');
	});
});

describe('HlmCalendar (react-day-picker Numerals example)', () => {
	it('should use Devanagari numerals [rdp-589]', async () => {
		await render(`<hlm-calendar numerals="deva" locale="hi" [today]="today" />`, {
			imports,
			componentProperties: { today: new Date(2025, 10, 25) },
		});
		expect(screen.getByRole('grid')).toHaveTextContent('२५');
		expect(screen.getByRole('grid')).not.toHaveTextContent('25');
	});

	it('prints the caption, the week numbers and the year select in the numbering system', async () => {
		await render(
			`<hlm-calendar numerals="arab" showWeekNumber captionLayout="dropdown" [today]="today" />
			<hlm-calendar numerals="arab" [today]="today" />`,
			{ imports, componentProperties: { today: new Date(2021, 10, 25) } },
		);
		expect(screen.getByRole('rowheader', { name: 'Week 45' })).toHaveTextContent('٤٥');
		expect(screen.getByRole('option', { name: '٢٠٢١' })).toBeInTheDocument();
		expect(screen.getAllByText('November ٢٠٢١').length).toBeGreaterThan(0);
	});
});
