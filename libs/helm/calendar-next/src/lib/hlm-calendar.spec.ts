import { provideBrnCalendarConfig } from '@spartan-ng/brain/calendar-next';
import { fireEvent, render, screen } from '@testing-library/angular';
import { HlmCalendarImports, provideHlmCalendarConfig } from '../index';

const imports = [...HlmCalendarImports];
const start = new Date(2026, 5, 15);

function day(date: number, root: ParentNode = document): HTMLButtonElement {
	const found = Array.from(root.querySelectorAll<HTMLButtonElement>('button[data-brn-calendar-day]')).find(
		(button) => button.textContent?.trim() === String(date) && !button.hasAttribute('data-outside'),
	);
	if (found === undefined) throw new Error(`no day ${date} inside its month`);
	return found;
}

function cell(date: number, root: ParentNode = document): HTMLElement {
	const found = day(date, root).closest<HTMLElement>('td');
	if (found === null) throw new Error(`day ${date} is not inside a cell`);
	return found;
}

const captions = (): string[] =>
	Array.from(document.querySelectorAll('[brnCalendarLabel]')).map((label) => label.textContent?.trim() ?? '');

describe('HlmCalendar', () => {
	it('renders the shadcn parts with their classes', async () => {
		await render(`<hlm-calendar data-testid="calendar" [defaultFocusedDate]="start" />`, {
			imports,
			componentProperties: { start },
		});
		const calendar = screen.getByTestId('calendar');
		expect(calendar).toHaveAttribute('data-slot', 'calendar');
		expect(calendar).toHaveClass(
			'spartan-calendar',
			'group/calendar',
			'bg-background',
			'in-data-[slot=card-content]:bg-transparent',
			'in-data-[slot=popover-content]:bg-transparent',
			'block',
			'w-fit',
		);
		expect(captions()).toEqual(['June 2026']);
		expect(calendar.querySelector('[brnCalendarLabel]')).toHaveClass('text-sm', 'font-medium', 'select-none');
		expect(day(15)).toHaveClass(
			'spartan-button',
			'spartan-button-variant-ghost',
			'data-[selected-single=true]:bg-primary',
			'data-range-middle:bg-muted',
			'group-data-focused/day:ring-[3px]',
			'min-w-(--cell-size)',
		);
		expect(cell(15)).toHaveClass('group/day', 'aspect-square', 'rounded-(--cell-radius)', 'data-today:bg-muted');
		expect(calendar.querySelector('table')).toHaveClass('w-full', 'border-collapse');
		expect(Array.from(calendar.querySelectorAll('th')).map((th) => th.textContent?.trim())).toEqual([
			'Su',
			'Mo',
			'Tu',
			'We',
			'Th',
			'Fr',
			'Sa',
		]);
		expect(calendar.querySelector('th')).toHaveAttribute('abbr', 'Sunday');
	});

	it('names the month buttons and every day, and selects the pressed day', async () => {
		const changed = vi.fn();
		await render(`<hlm-calendar [defaultFocusedDate]="start" (valueChange)="changed($event)" />`, {
			imports,
			componentProperties: { start, changed },
		});
		expect(screen.getByRole('button', { name: 'Go to the previous month' })).toBeInTheDocument();
		expect(screen.getByRole('button', { name: 'Go to the next month' })).toBeInTheDocument();
		expect(day(20)).toHaveAttribute('aria-label', 'Saturday, June 20, 2026');
		expect(day(20)).not.toHaveAttribute('data-selected-single');
		fireEvent.click(day(20));
		await screen.findByRole('gridcell', { selected: true });
		expect(changed).toHaveBeenCalledWith(new Date(2026, 5, 20));
		expect(day(20)).toHaveAttribute('data-selected-single', 'true');
		expect(cell(20)).toHaveAttribute('data-selected', '');
		fireEvent.click(screen.getByRole('button', { name: 'Go to the next month' }));
		await screen.findByText('July 2026');
		expect(captions()).toEqual(['July 2026']);
	});

	it('marks the cell of the day that holds focus', async () => {
		await render(`<hlm-calendar [defaultFocusedDate]="start" />`, { imports, componentProperties: { start } });
		expect(cell(15)).not.toHaveAttribute('data-focused');
		day(15).focus();
		await vi.waitFor(() => expect(cell(15)).toHaveAttribute('data-focused', ''));
		day(15).blur();
		await vi.waitFor(() => expect(cell(15)).not.toHaveAttribute('data-focused'));
	});

	it('marks the ends and the middle of a range and leaves selected-single to the other modes', async () => {
		await render(`<hlm-calendar mode="range" [defaultValue]="range" [defaultFocusedDate]="start" />`, {
			imports,
			componentProperties: { start, range: { start: new Date(2026, 5, 10), end: new Date(2026, 5, 12) } },
		});
		expect(day(10)).toHaveAttribute('data-range-start', '');
		expect(day(11)).toHaveAttribute('data-range-middle', '');
		expect(day(12)).toHaveAttribute('data-range-end', '');
		for (const date of [10, 11, 12]) expect(day(date)).not.toHaveAttribute('data-selected-single');
		expect(cell(11)).toHaveAttribute('aria-selected', 'true');
	});

	it('marks every day of the multiple mode as selected-single', async () => {
		await render(`<hlm-calendar mode="multiple" [defaultValue]="dates" [defaultFocusedDate]="start" />`, {
			imports,
			componentProperties: { start, dates: [new Date(2026, 5, 4), new Date(2026, 5, 6)] },
		});
		expect(day(4)).toHaveAttribute('data-selected-single', 'true');
		expect(day(6)).toHaveAttribute('data-selected-single', 'true');
		expect(day(5)).not.toHaveAttribute('data-selected-single');
	});

	it('shows a label by default and native selects for the dropdown caption layouts', async () => {
		const { rerender } = await render(`<hlm-calendar [captionLayout]="layout" [defaultFocusedDate]="start" />`, {
			imports,
			componentProperties: { start, layout: undefined as string | undefined },
		});
		expect(document.querySelectorAll('select')).toHaveLength(0);
		await rerender({ componentProperties: { start, layout: 'dropdown' } });
		const month = screen.getByRole('combobox', { name: 'Choose the month' });
		const year = screen.getByRole('combobox', { name: 'Choose the year' });
		expect(month).toHaveClass('bg-popover', 'absolute', 'inset-0', 'opacity-0');
		expect(month.parentElement).toHaveClass('spartan-calendar-dropdown-root', 'relative', 'rounded-(--cell-radius)');
		expect(month.nextElementSibling).toHaveClass('spartan-calendar-caption-label', 'flex', 'items-center', 'gap-1');
		expect((month as HTMLSelectElement).value).toBe('5');
		expect((year as HTMLSelectElement).value).toBe('2026');
		expect(Array.from((month as HTMLSelectElement).options).map((option) => option.textContent?.trim())).toEqual([
			'Jan',
			'Feb',
			'Mar',
			'Apr',
			'May',
			'Jun',
			'Jul',
			'Aug',
			'Sep',
			'Oct',
			'Nov',
			'Dec',
		]);
		await rerender({ componentProperties: { start, layout: 'dropdown-months' } });
		expect(screen.queryByRole('combobox', { name: 'Choose the year' })).toBeNull();
		expect(screen.getByRole('combobox', { name: 'Choose the month' })).toBeInTheDocument();
		await rerender({ componentProperties: { start, layout: 'dropdown-years' } });
		expect(screen.queryByRole('combobox', { name: 'Choose the month' })).toBeNull();
		expect(screen.getByRole('combobox', { name: 'Choose the year' })).toBeInTheDocument();
	});

	it('moves to the month and the year picked in the selects and keeps the grid labelled', async () => {
		await render(`<hlm-calendar captionLayout="dropdown" [defaultFocusedDate]="start" />`, {
			imports,
			componentProperties: { start },
		});
		fireEvent.change(screen.getByRole('combobox', { name: 'Choose the month' }), { target: { value: '2' } });
		await vi.waitFor(() => expect(captions()).toEqual(['March 2026']));
		fireEvent.change(screen.getByRole('combobox', { name: 'Choose the year' }), { target: { value: '2024' } });
		await vi.waitFor(() => expect(captions()).toEqual(['March 2024']));
		expect(screen.getByRole('grid', { name: 'March 2024' })).toBeInTheDocument();
		expect(day(15)).toHaveAttribute('tabindex', '0');
	});

	it('does not move the focused date when the selects are synced on render [old-cal-50]', async () => {
		const { fixture } = await render(
			`<hlm-calendar mode="range" captionLayout="dropdown" [numberOfMonths]="2" [defaultFocusedDate]="start" />`,
			{ imports, componentProperties: { start } },
		);
		await fixture.whenStable();
		await new Promise((resolve) => setTimeout(resolve));
		await fixture.whenStable();
		const focused = document.querySelector<HTMLButtonElement>('button[data-brn-calendar-day][tabindex="0"]');
		expect(focused).toHaveAttribute('aria-label', 'Monday, June 15, 2026');
		expect(captions()).toEqual(['June 2026', 'July 2026']);
		expect(
			screen
				.getAllByRole('combobox', { name: 'Choose the month' })
				.map((select) => (select as HTMLSelectElement).value),
		).toEqual(['5', '6']);
	});

	it('reads the brain and the helm config, the helm config first, and the input before both', async () => {
		const providers = [
			provideBrnCalendarConfig({ numberOfMonths: 3, weekStartsOn: 1 }),
			provideHlmCalendarConfig({ numberOfMonths: 2, captionLayout: 'dropdown', nextMonthLabel: 'Later' }),
		];
		const { rerender } = await render(`<hlm-calendar [numberOfMonths]="months" [defaultFocusedDate]="start" />`, {
			imports,
			providers,
			componentProperties: { start, months: undefined as number | undefined },
		});
		expect(document.querySelectorAll('table')).toHaveLength(2);
		expect(document.querySelector('th')?.textContent?.trim()).toBe('Mo');
		expect(screen.getAllByRole('combobox', { name: 'Choose the month' })).toHaveLength(2);
		expect(screen.getByRole('button', { name: 'Later' })).toBeInTheDocument();
		await rerender({ componentProperties: { start, months: 1 } });
		expect(document.querySelectorAll('table')).toHaveLength(1);
	});

	it('formats the names in the given locale', async () => {
		await render(`<hlm-calendar locale="de-DE" [defaultFocusedDate]="start" />`, {
			imports,
			componentProperties: { start },
		});
		expect(captions()).toEqual(['Juni 2026']);
		expect(document.querySelector('th')).toHaveAttribute('abbr', 'Sonntag');
		expect(day(20)).toHaveAttribute('aria-label', 'Samstag, 20. Juni 2026');
	});

	it('names the weekdays by two letters, or by the narrow or short name of the locale', async () => {
		const { rerender } = await render(`<hlm-calendar [weekdayFormat]="format" [defaultFocusedDate]="start" />`, {
			imports,
			componentProperties: { start, format: undefined as string | undefined },
		});
		const header = (): string | undefined => document.querySelectorAll('th')[1]?.textContent?.trim();
		expect(header()).toBe('Mo');
		await rerender({ componentProperties: { start, format: 'narrow' } });
		expect(header()).toBe('M');
		await rerender({ componentProperties: { start, format: 'short' } });
		expect(header()).toBe('Mon');
	});

	it('submits the selected day with the form under its name', async () => {
		await render(
			`<form data-testid="form"><hlm-calendar name="date" [defaultValue]="start" [defaultFocusedDate]="start" /></form>`,
			{ imports, componentProperties: { start } },
		);
		expect(new FormData(screen.getByTestId<HTMLFormElement>('form')).getAll('date')).toEqual(['2026-06-15']);
	});
});
