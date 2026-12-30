import { render, screen } from '@testing-library/angular';
import { userEvent } from 'vitest/browser';
import { HlmCalendarImports } from '../index';

const imports = [...HlmCalendarImports];
const LABEL = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });

const previousButton = (): HTMLElement => screen.getByRole('button', { name: 'Go to the previous month' });
const nextButton = (): HTMLElement => screen.getByRole('button', { name: 'Go to the next month' });
const dateButton = (date: Date): HTMLButtonElement =>
	screen.getByRole<HTMLButtonElement>('button', { name: new RegExp(`^(Today, )?${LABEL.format(date)}(, selected)?$`) });
const grids = (): (string | undefined)[] =>
	screen
		.getAllByRole('grid')
		.map((grid) => document.getElementById(grid.getAttribute('aria-labelledby') ?? '')?.textContent.trim());

describe('HlmCalendar (react-day-picker disableNavigation)', () => {
	const defaultMonth = new Date(2025, 6, 1);
	const lastDay = new Date(2025, 6, 31);
	const previousDay = new Date(2025, 6, 30);

	const held = async (layout = 'label'): Promise<{ months: Date[]; detectChanges: () => void }> => {
		const months: Date[] = [];
		const view = await render(
			`<hlm-calendar
				mode="single"
				disableNavigation
				[captionLayout]="layout"
				[defaultFocusedDate]="defaultMonth"
				[defaultValue]="lastDay"
				(monthChange)="months.push($event)"
			/>`,
			{ imports, componentProperties: { defaultMonth, lastDay, layout, months } },
		);
		return { months, detectChanges: () => view.detectChanges() };
	};

	it('keyboard navigation stays within the visible month [rdp-31]', async () => {
		await held();
		dateButton(lastDay).focus();
		expect(document.activeElement).toBe(dateButton(lastDay));

		await userEvent.keyboard('{ArrowRight}');
		expect(document.activeElement).toBe(dateButton(lastDay));
		expect(grids()).toEqual(['July 2025']);

		await userEvent.keyboard('{ArrowLeft}');
		expect(document.activeElement).toBe(dateButton(previousDay));
	});

	it('blocks both month buttons and leaves the month where it is when they are pressed', async () => {
		const view = await held();
		expect(previousButton().getAttribute('aria-disabled')).toBe('true');
		expect(nextButton().getAttribute('aria-disabled')).toBe('true');

		nextButton().click();
		previousButton().click();
		view.detectChanges();
		expect(grids()).toEqual(['July 2025']);
		expect(view.months).toEqual([]);
	});

	it('disables the month and year selects', async () => {
		await held('dropdown');
		expect(screen.getByRole<HTMLSelectElement>('combobox', { name: 'Choose the Month' }).disabled).toBe(true);
		expect(screen.getByRole<HTMLSelectElement>('combobox', { name: 'Choose the Year' }).disabled).toBe(true);
	});

	it('does not open the year view from the caption', async () => {
		await held('views');
		const caption = screen.getByRole<HTMLButtonElement>('button', { name: 'July 2025' });
		expect(caption.disabled).toBe(true);
	});

	it('selects a pressed day of the next month and keeps July shown', async () => {
		const outside = new Date(2025, 7, 1);
		await held();
		await userEvent.click(dateButton(outside));
		expect(grids()).toEqual(['July 2025']);
		expect(dateButton(outside).getAttribute('data-selected')).toBe('');
	});
});

describe('HlmCalendar (react-day-picker pagedNavigation)', () => {
	const paged = (): Promise<unknown> =>
		render(
			`<hlm-calendar mode="single" pagedNavigation [numberOfMonths]="3" [defaultFocusedDate]="shown" [min]="start" />`,
			{ imports, componentProperties: { shown: new Date(2020, 4, 31), start: new Date(2020, 3, 10) } },
		);

	it('the next button moves by the number of shown months', async () => {
		await paged();
		expect(grids()).toEqual(['May 2020', 'June 2020', 'July 2020']);
		await userEvent.click(nextButton());
		expect(grids()).toEqual(['August 2020', 'September 2020', 'October 2020']);
	});

	it('the previous button stops at the month of min', async () => {
		await paged();
		await userEvent.click(previousButton());
		expect(grids()).toEqual(['April 2020', 'May 2020', 'June 2020']);
		expect(previousButton().getAttribute('aria-disabled')).toBe('true');
	});
});
