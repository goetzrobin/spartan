import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import {
	BrnCalendarCell,
	BrnCalendarDay,
	BrnCalendarGrid,
	BrnCalendarMotionPartMark,
	BrnCalendarRoot,
	BrnCalendarWeekday,
	BrnCalendarWeekNumber,
	BrnCalendarWeekNumberHeader,
} from '@spartan-ng/brain/calendar-next';
import { hlm } from '@spartan-ng/helm/utils';
import {
	HLM_CALENDAR_CELL_AFTER_WEEK_NUMBER_CLASS,
	HLM_CALENDAR_CELL_CLASS,
	HLM_CALENDAR_UI_CLASSES,
} from './hlm-calendar.classes';
import type { HlmCalendarTexts } from './hlm-calendar.formats';

/** The class of each custom modifier, by the name of the modifier. */
export type HlmCalendarModifiersClassNames = Readonly<Record<string, string>>;

/** The weekday header and the weeks of one month of hlm-calendar. A hidden day keeps its cell and has no button. */
@Component({
	selector: 'table[hlm-calendar-grid]',
	imports: [
		BrnCalendarCell,
		BrnCalendarDay,
		BrnCalendarMotionPartMark,
		BrnCalendarWeekday,
		BrnCalendarWeekNumber,
		BrnCalendarWeekNumberHeader,
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [{ directive: BrnCalendarGrid, inputs: ['month'] }],
	host: { class: 'w-full border-collapse' },
	template: `
		<thead brnCalendarMotionPart="weekdays">
			<tr class="flex">
				@if (showWeekNumber()) {
					<th
						brnCalendarWeekNumberHeader
						[class]="_ui.weekNumberHeader"
						[attr.aria-label]="text().weekNumberHeaderLabel()"
					>
						@if (text().weekNumberHeader(); as header) {
							{{ header }}
						} @else {
							<span class="sr-only">{{ text().weekNumberHeaderLabel() }}</span>
						}
					</th>
				}
				@for (weekday of _grid.weekdays(); track $index) {
					<th
						brnCalendarWeekday
						class="text-muted-foreground flex-1 rounded-(--cell-radius) text-[0.8rem] font-normal select-none"
						[attr.abbr]="text().weekdayName(weekday, 'long')"
					>
						{{ text().weekdayName(weekday, 'header') }}
					</th>
				}
			</tr>
		</thead>
		<tbody brnCalendarMotionPart="weeks" [class]="_ui.weeks">
			@for (week of _grid.weeks(); track $index) {
				<tr class="mt-2 flex w-full">
					@if (showWeekNumber()) {
						<td
							#number="brnCalendarWeekNumber"
							[brnCalendarWeekNumber]="week"
							[class]="_ui.weekNumber"
							[attr.aria-label]="text().weekNumberLabel(number.weekNumber())"
						>
							<div [class]="_ui.weekNumberContent">{{ text().weekNumber(number.weekNumber()) }}</div>
						</td>
					}
					@for (day of week; track _root.key(day)) {
						@let marks = _root.marks(_grid.month(), day);
						<td [brnCalendarCell]="day" [class]="_cellClass(marks.modifiers)">
							@if (!marks.hidden) {
								<button
									[brnCalendarDay]="day"
									[class]="_ui.day"
									[attr.aria-label]="text().dayLabel(_grid.month(), day)"
								>
									{{ text().day(day) }}
								</button>
							}
						</td>
					}
				</tr>
			}
		</tbody>
	`,
})
export class HlmCalendarGrid<D> {
	protected readonly _root = inject<BrnCalendarRoot<D>>(BrnCalendarRoot);
	protected readonly _grid = inject<BrnCalendarGrid<D>>(BrnCalendarGrid, { self: true });

	/** The texts of the calendar this month belongs to. */
	public readonly text = input.required<HlmCalendarTexts<D>>();

	/** Shows the number of each week in a column before the days. */
	public readonly showWeekNumber = input<boolean>(false);

	/** A class for the cell of each day that matches the modifier of that name. */
	public readonly modifiersClassNames = input<HlmCalendarModifiersClassNames | undefined>(undefined);

	protected readonly _ui = HLM_CALENDAR_UI_CLASSES;
	private readonly _baseCellClass = computed(() =>
		this.showWeekNumber() ? HLM_CALENDAR_CELL_AFTER_WEEK_NUMBER_CLASS : HLM_CALENDAR_CELL_CLASS,
	);

	protected _cellClass(modifiers: readonly string[]): string {
		const names = this.modifiersClassNames();
		if (names === undefined || modifiers.length === 0) return this._baseCellClass();
		return hlm(this._baseCellClass(), ...modifiers.map((name) => names[name]));
	}
}
