import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnCalendarImports } from '../index';
import { cellOf, dayButton, one, settle, text } from './brn-calendar-host.test';
import type { BrnCalendarModifiers } from './model/brn-calendar-model';
import type { BrnCalendarMode, BrnCalendarValue } from './model/brn-calendar-selection';
import type { BrnCalendarDayMarks } from './model/brn-calendar-views';

const DAYS_PER_WEEK = 7;

interface Week {
	readonly from: Date;
	readonly to: Date;
}

@Component({
	selector: 'brn-test-pressed-calendar',
	imports: [BrnCalendarImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnCalendarRoot
			#calendar="brnCalendarRoot"
			[mode]="mode()"
			[readOnly]="readOnly()"
			[disabled]="disabled()"
			[defaultValue]="defaultValue()"
			[today]="today()"
			[modifiers]="modifiers()"
		>
			<table brnCalendarGrid #grid="brnCalendarGrid" aria-label="month">
				<tbody>
					@for (week of grid.weeks(); track $index) {
						<tr>
							@for (day of week; track day.getTime()) {
								@let marks = calendar.marks(grid.month(), day);
								<td
									[brnCalendarCell]="day"
									[style.background-color]="marks.selected || marks.rangeMiddle ? selectedColor() : null"
								>
									<button [brnCalendarDay]="day" #button="brnCalendarDay" (click)="dayClick()(day, button.marks())">
										{{ day.getDate() }}
									</button>
								</td>
							}
						</tr>
					}
				</tbody>
			</table>
			<p data-testid="footer">{{ footer() }}</p>
		</div>
	`,
})
class BrnTestPressedCalendar {
	public readonly mode = signal<BrnCalendarMode>('single');
	public readonly readOnly = signal(false);
	public readonly disabled = signal(false);
	public readonly defaultValue = signal<BrnCalendarValue<Date>>(null);
	public readonly today = signal(new Date(2021, 10, 25));
	public readonly selectedColor = signal<string | null>(null);
	public readonly week = signal<Week | null>(null);
	public readonly footer = signal('');
	public readonly dayClick = signal<(day: Date, marks: BrnCalendarDayMarks) => void>(() => undefined);
	public readonly modifiers = computed<BrnCalendarModifiers<Date>>(() => {
		const week = this.week();
		return { selected: week ?? false };
	});
}

async function pressed(configure: (host: BrnTestPressedCalendar) => void) {
	const fixture = TestBed.createComponent(BrnTestPressedCalendar);
	configure(fixture.componentInstance);
	await settle(fixture);
	const press = async (day: number): Promise<void> => {
		dayButton(day).click();
		await settle(fixture);
	};
	return { press };
}

function weekOf(day: Date): Week {
	const from = new Date(day.getFullYear(), day.getMonth(), day.getDate() - day.getDay());
	return { from, to: new Date(from.getFullYear(), from.getMonth(), from.getDate() + DAYS_PER_WEEK - 1) };
}

describe('a calendar whose consumer listens to the day buttons (react-day-picker CustomWeek)', () => {
	const week = [21, 22, 23, 24, 25, 26, 27];
	const custom = (): ReturnType<typeof pressed> =>
		pressed((host) => {
			host.readOnly.set(true);
			host.dayClick.set((day, marks) => host.week.set(marks.selected ? null : weekOf(day)));
		});
	const selected = (): string[] =>
		Array.from(document.querySelectorAll('[role="gridcell"][aria-selected="true"]')).map(text);

	describe('when a day is clicked', () => {
		it('the whole week should appear selected [rdp-452]', async () => {
			const { press } = await custom();
			await press(25);
			for (const day of week) expect(cellOf(dayButton(day))).toHaveAttribute('aria-selected', 'true');
			expect(selected()).toEqual(week.map(String));
		});

		describe('when clicking the day again', () => {
			it('the whole week should not be selected [rdp-453]', async () => {
				const { press } = await custom();
				await press(25);
				expect(selected()).toEqual(week.map(String));
				await press(25);
				for (const day of week) expect(cellOf(dayButton(day))).not.toHaveAttribute('aria-selected', 'true');
				expect(selected()).toEqual([]);
			});
		});
	});
});

describe('a calendar whose consumer listens to the day buttons (react-day-picker ModifiersToday)', () => {
	const today = (): ReturnType<typeof pressed> =>
		pressed((host) => {
			host.today.set(new Date(2022, 5, 10));
			host.footer.set('Try clicking the today’s date.');
			host.dayClick.set((_, marks) =>
				host.footer.set(marks.today ? 'You clicked the today’s date.' : 'This is not the today’s date.'),
			);
		});
	const footer = (): string => text(one('[data-testid="footer"]'));

	it('should update the footer when the today date is clicked [rdp-565]', async () => {
		const { press } = await today();
		expect(footer()).toBe('Try clicking the today’s date.');
		await press(10);
		expect(footer()).toBe('You clicked the today’s date.');
	});

	it('should update the footer when another date is clicked [rdp-566]', async () => {
		const { press } = await today();
		await press(11);
		expect(footer()).toBe('This is not the today’s date.');
	});
});

describe('a calendar whose consumer styles the selected cells (react-day-picker DisabledSelectedDate)', () => {
	const disabled = async (): Promise<void> => {
		const today = new Date(2025, 2, 8);
		await pressed((host) => {
			host.mode.set('range');
			host.disabled.set(true);
			host.today.set(today);
			host.selectedColor.set('red');
			host.defaultValue.set({ start: today, end: new Date(2025, 2, 11) });
		});
	};

	it.each([8, 9, 10, 11])('renders March %s with the selected style [rdp-459]', async (day) => {
		await disabled();
		expect(dayButton(day)).toBeDisabled();
		expect(cellOf(dayButton(day))).toHaveStyle('background-color: rgb(255, 0, 0)');
	});

	it.each([7, 12])('does not render March %s with the selected style [rdp-461]', async (day) => {
		await disabled();
		expect(dayButton(day)).toBeDisabled();
		expect(cellOf(dayButton(day))).not.toHaveStyle('background-color: rgb(255, 0, 0)');
	});
});
