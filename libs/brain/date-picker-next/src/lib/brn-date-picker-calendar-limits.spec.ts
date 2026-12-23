import { signal } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { BrnCalendarImports } from '@spartan-ng/brain/calendar-next';
import { BrnPopoverImports } from '@spartan-ng/brain/popover-next';
import { render, screen } from '@testing-library/angular';
import { userEvent } from 'vitest/browser';
import { BrnDatePickerImports } from '../index';
import { at, editFormat, field, parse } from './brn-date-picker-host.test';

const june = (day: number): Date => at(2024, 6, day);

async function picker(attributes: string, calendar: string, limit: unknown, changed = vi.fn()) {
	const view = await render(
		`<div brnDatePicker ${attributes} [editFormat]="editFormat" [parse]="parse" (valueChange)="changed($event)">
			<input brnDatePickerInput aria-label="Dates" />
			<button brnDatePickerTrigger data-testid="trigger">Open</button>
			<div brnPopoverPopup *brnPopoverPortal data-testid="popup">
				<div brnCalendarRoot brnDatePickerCalendar [defaultFocusedDate]="start" ${calendar}>
					<table brnCalendarGrid #grid="brnCalendarGrid" aria-label="month">
						<tbody>
							@for (week of grid.weeks(); track $index) {
								<tr>
									@for (day of week; track day.getTime()) {
										<td [brnCalendarCell]="day">
											<button [brnCalendarDay]="day" [attr.aria-label]="day.toDateString()">{{ day.getDate() }}</button>
										</td>
									}
								</tr>
							}
						</tbody>
					</table>
				</div>
			</div>
		</div>`,
		{
			imports: [...BrnDatePickerImports, ...BrnCalendarImports, ...BrnPopoverImports],
			componentProperties: { changed, editFormat, parse, limit, max: june(20), start: june(12) },
		},
	);
	await view.fixture.whenStable();
	return { fixture: view.fixture as ComponentFixture<unknown>, changed };
}

const typed = async (text: string): Promise<void> => {
	await userEvent.click(field());
	await userEvent.fill(field(), text);
	field().blur();
	await vi.waitFor(() => expect(field()).not.toHaveFocus());
};

const why = 'The date picker could take a typed date that its calendar refuses. ';
const errors = [
	{
		name: 'min',
		limit: june(10),
		message: `The calendar of a date picker has its own min. ${why}Fix: set \`min\` on the date picker, not on its calendar.`,
	},
	{
		name: 'max',
		limit: june(20),
		message: `The calendar of a date picker has its own max. ${why}Fix: set \`max\` on the date picker, not on its calendar.`,
	},
	{
		name: 'dateDisabled',
		limit: june(15),
		message: `The calendar of a date picker has its own dateDisabled. ${why}Fix: set \`dateDisabled\` on the date picker, not on its calendar.`,
	},
	{
		name: 'minSelected',
		limit: 2,
		message: `The calendar of a date picker has its own minSelected. ${why}Fix: set \`minSelected\` on the date picker, not on its calendar.`,
	},
	{
		name: 'maxSelected',
		limit: 2,
		message: `The calendar of a date picker has its own maxSelected. ${why}Fix: set \`maxSelected\` on the date picker, not on its calendar.`,
	},
	{
		name: 'excludeDisabled',
		limit: true,
		message: `The calendar of a date picker has its own excludeDisabled. ${why}Fix: set \`excludeDisabled\` on the date picker, not on its calendar.`,
	},
	{
		name: 'startMonth',
		limit: june(1),
		message: `The calendar of a date picker has its own startMonth. ${why}Fix: set \`startMonth\` on the date picker, not on its calendar.`,
	},
	{
		name: 'endMonth',
		limit: june(1),
		message: `The calendar of a date picker has its own endMonth. ${why}Fix: set \`endMonth\` on the date picker, not on its calendar.`,
	},
	{
		name: 'dateHidden',
		limit: june(9),
		message: `The calendar of a date picker has its own dateHidden. ${why}Fix: set \`dateHidden\` on the date picker, not on its calendar.`,
	},
];

describe('a limit on the calendar inside a date picker', () => {
	const caught = (event: ErrorEvent): void => {
		event.preventDefault();
		event.stopImmediatePropagation();
	};

	beforeEach(() => {
		window.addEventListener('error', caught, { capture: true });
	});
	afterEach(() => {
		window.removeEventListener('error', caught, { capture: true });
	});

	it.each(errors)('is an error that says where it belongs: $name', async ({ name, limit, message }) => {
		const { fixture } = await picker('mode="range"', `[${name}]="limit"`, limit);
		screen.getByTestId('trigger').click();
		expect(() => fixture.detectChanges()).toThrow(new Error(message));
	});

	it('is an error also when it is false', async () => {
		const { fixture } = await picker('mode="range"', '[excludeDisabled]="limit"', false);
		screen.getByTestId('trigger').click();
		expect(() => fixture.detectChanges()).toThrow(/has its own excludeDisabled/);
	});

	it('is an error when it arrives while the popup is open', async () => {
		const limit = signal<Date | undefined>(undefined);
		const { fixture } = await picker('', '[min]="limit()"', limit);
		await userEvent.click(screen.getByTestId('trigger'));
		expect(await screen.findByRole('button', { name: june(18).toDateString() })).toBeEnabled();
		limit.set(june(10));
		expect(() => fixture.detectChanges()).toThrow(/has its own min/);
	});
});

describe('a calendar inside a date picker that keeps to the limits of the picker', () => {
	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it.each([undefined, null])('takes a limit of its own that is %s for no limit', async (limit) => {
		await picker('[max]="max"', '[min]="limit" [max]="limit" [dateDisabled]="limit"', limit);
		await userEvent.click(screen.getByTestId('trigger'));
		expect(await screen.findByRole('button', { name: june(18).toDateString() })).toBeEnabled();
		expect(screen.getByRole('button', { name: june(21).toDateString() })).toBeDisabled();
	});

	it('ignores a limit of its own in production, where the limit of the date picker holds for presses and typed dates', async () => {
		const { changed } = await picker('[max]="limit"', '[min]="limit"', june(20));
		vi.stubGlobal('ngDevMode', false);
		await userEvent.click(screen.getByTestId('trigger'));
		await screen.findByTestId('popup');
		expect(screen.getByRole('button', { name: june(21).toDateString() })).toBeDisabled();
		expect(screen.getByRole('button', { name: june(18).toDateString() })).toBeEnabled();
		await userEvent.keyboard('{Escape}');
		await typed('18/06/2024');
		await vi.waitFor(() => expect(changed).toHaveBeenCalledExactlyOnceWith(june(18)));
	});
});

describe('a limit on the date picker', () => {
	it.each([
		['min', june(10), 9],
		['max', june(20), 21],
		['dateDisabled', june(15), 15],
	])('holds for a press and for a typed date: %s', async (name, limit, day) => {
		const { changed } = await picker(`[${name}]="limit"`, '', limit);
		await userEvent.click(screen.getByTestId('trigger'));
		await screen.findByTestId('popup');
		expect(screen.getByRole('button', { name: june(day).toDateString() })).toBeDisabled();
		await userEvent.keyboard('{Escape}');
		await typed(editFormat(june(day)));
		await vi.waitFor(() => expect(field()).toHaveAttribute('data-rejected'));
		expect(changed).not.toHaveBeenCalled();
	});
});

describe('the months and hidden days of a date picker', () => {
	it.each([
		['startMonth', june(1), at(2024, 5, 31), at(2024, 6, 1)],
		['endMonth', june(1), at(2024, 7, 1), at(2024, 6, 30)],
		['dateHidden', june(15), june(15), june(16)],
	])('hold for the calendar and for a typed date: %s', async (name, limit, refused, taken) => {
		const { changed } = await picker(`[${name}]="limit"`, '', limit);
		await userEvent.click(screen.getByTestId('trigger'));
		expect(await screen.findByRole('button', { name: june(12).toDateString() })).toBeEnabled();
		for (const button of screen.queryAllByRole('button', { name: refused.toDateString() }))
			expect(button).toBeDisabled();
		await userEvent.keyboard('{Escape}');
		await typed(editFormat(refused));
		await vi.waitFor(() => expect(field()).toHaveAttribute('data-rejected'));
		expect(changed).not.toHaveBeenCalled();
		await typed(editFormat(taken));
		await vi.waitFor(() => expect(changed).toHaveBeenCalledExactlyOnceWith(taken));
	});

	it.each([
		['startMonth', '{PageUp}'],
		['endMonth', '{PageDown}'],
	])('keep the calendar in the allowed months: %s', async (name, key) => {
		await picker(`[${name}]="limit"`, '', june(1));
		await userEvent.click(screen.getByTestId('trigger'));
		await vi.waitFor(() => expect(document.activeElement).toHaveAttribute('data-brn-calendar-day'));
		await userEvent.keyboard(key);
		await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
		expect(document.activeElement?.getAttribute('aria-label')).toMatch(/ Jun \d\d 2024$/);
	});
});
