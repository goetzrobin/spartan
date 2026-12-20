import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronLeft, lucideChevronRight } from '@ng-icons/lucide';
import { BrnCalendarImports, BrnCalendarRoot, injectBrnCalendarConfig } from '@spartan-ng/brain/calendar-next';
import { brnOptional, brnOptionalBoolean, type BrnUnset } from '@spartan-ng/brain/core';
import { injectDateAdapter } from '@spartan-ng/brain/date-time';
import { classes } from '@spartan-ng/helm/utils';
import { HlmCalendarCaptionSelects } from './hlm-calendar-caption-selects';
import {
	HLM_CALENDAR_CELL_AFTER_WEEK_NUMBER_CLASS,
	HLM_CALENDAR_CELL_CLASS,
	HLM_CALENDAR_LAYOUT_CLASSES,
	HLM_CALENDAR_ROOT_CLASS,
	HLM_CALENDAR_UI_CLASSES,
	hlmCalendarCaptionClass,
} from './hlm-calendar.classes';
import { hlmCalendarTexts, type HlmCalendarFormatters, type HlmCalendarLabelsInput } from './hlm-calendar.formats';
import type { HlmCalendarNumerals } from './hlm-calendar.numerals';
import {
	hlmCalendarNavigationLabel,
	injectHlmCalendarSettings,
	provideHlmCalendarConfigLayer,
	type HlmCalendarCaptionLayout,
	type HlmCalendarNavLayout,
	type HlmCalendarWeekdayFormat,
} from './hlm-calendar.token';

@Component({
	selector: 'hlm-calendar',
	exportAs: 'hlmCalendar',
	imports: [BrnCalendarImports, HlmCalendarCaptionSelects, NgIcon, NgTemplateOutlet],
	providers: [provideHlmCalendarConfigLayer()],
	viewProviders: [provideIcons({ lucideChevronLeft, lucideChevronRight })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [
		{
			directive: BrnCalendarRoot,
			inputs: [
				'mode',
				'min',
				'max',
				'dateDisabled',
				'today',
				'defaultFocusedDate',
				'month',
				'weekStartsOn',
				'firstWeekContainsDate',
				'numberOfMonths',
				'pagedNavigation',
				'disableNavigation',
				'fixedWeeks',
				'preserveTime',
				'minSelected',
				'maxSelected',
				'excludeDisabled',
				'dir',
			],
			outputs: ['focusedDateChange', 'monthChange', 'nextClick', 'prevClick'],
		},
	],
	host: {
		'data-slot': 'calendar',
		class: 'block w-fit',
		'[attr.lang]': 'lang() ?? settings.locale()',
		'[attr.data-nav-layout]': 'navLayout() ?? null',
	},
	template: `
		<brn-calendar-inputs />
		<ng-template #previous>
			<button brnCalendarPreviousMonth [class]="_class().previous" [attr.aria-label]="_previousLabel()">
				<ng-icon name="lucideChevronLeft" class="spartan-rtl-flip" />
			</button>
		</ng-template>
		<ng-template #next>
			<button brnCalendarNextMonth [class]="_class().next" [attr.aria-label]="_nextLabel()">
				<ng-icon name="lucideChevronRight" class="spartan-rtl-flip" />
			</button>
		</ng-template>
		<ng-template #nav>
			<nav [class]="_class().nav" [attr.aria-label]="settings.navLabel()">
				<ng-container [ngTemplateOutlet]="previous" />
				<ng-container [ngTemplateOutlet]="next" />
			</nav>
		</ng-template>
		<div class="relative flex flex-col gap-4 md:flex-row">
			@if (navLayout() === undefined) {
				<ng-container [ngTemplateOutlet]="nav" />
			}
			@if (_root.view() !== 'days') {
				<div [class]="_class().month">
					<ng-container [ngTemplateOutlet]="navLayout() === 'around' ? previous : null" />
					<div [class]="_class().caption">
						<button brnCalendarViewTrigger="years" [class]="_ui.viewTrigger" aria-live="polite">
							{{ _viewHeading() }}
						</button>
					</div>
					<ng-container [ngTemplateOutlet]="navLayout() === 'around' ? next : null" />
					<ng-container [ngTemplateOutlet]="navLayout() === 'after' ? nav : null" />
					<div class="grid grid-cols-4 gap-2">
						@for (cell of _root.viewCells(); track cell.value) {
							@if (_root.view() === 'months') {
								<button [brnCalendarMonthCell]="cell" [class]="_ui.viewCell">
									{{ _text.monthName(cell.value) }}
								</button>
							} @else {
								<button [brnCalendarYearCell]="cell" [class]="_ui.viewCell">{{ _text.number(cell.value) }}</button>
							}
						}
					</div>
				</div>
			}
			@for (month of _shownMonths(); track _root.monthKey(month)) {
				<div [class]="_class().month">
					<ng-container [ngTemplateOutlet]="navLayout() === 'around' && $first ? previous : null" />
					<div [class]="_class().caption">
						@if (settings.captionLayout() === 'label') {
							<span brnCalendarLabel [class]="_captionClass()" [month]="month">
								@if (_text.gridLabel(month); as label) {
									<span aria-hidden="true">{{ _text.caption(month) }}</span>
									<span class="sr-only">{{ label }}</span>
								} @else {
									{{ _text.caption(month) }}
								}
							</span>
						} @else if (settings.captionLayout() === 'views') {
							<button brnCalendarViewTrigger="years" brnCalendarLabel [class]="_ui.viewTrigger" [month]="month">
								@if (_text.gridLabel(month); as label) {
									<span aria-hidden="true">{{ _text.caption(month) }}</span>
									<span class="sr-only">{{ label }}</span>
								} @else {
									{{ _text.caption(month) }}
								}
							</button>
						} @else {
							<span brnCalendarLabel class="sr-only" [month]="month">
								{{ _text.gridLabel(month) ?? _text.caption(month) }}
							</span>
							<hlm-calendar-caption-selects
								class="flex h-(--cell-size) w-full items-center justify-center gap-1.5 text-sm font-medium"
								[month]="month"
								[text]="_text"
								[settings]="settings"
								[config]="_config"
								[reverseYears]="reverseYears()"
							/>
						}
					</div>
					<ng-container [ngTemplateOutlet]="navLayout() === 'around' && $last ? next : null" />
					<ng-container [ngTemplateOutlet]="navLayout() === 'after' && $last ? nav : null" />
					<table brnCalendarGrid #grid="brnCalendarGrid" class="w-full border-collapse" [month]="month">
						<thead>
							<tr class="flex">
								@if (showWeekNumber()) {
									<th
										brnCalendarWeekNumberHeader
										[class]="_ui.weekNumberHeader"
										[attr.aria-label]="_text.weekNumberHeaderLabel()"
									>
										@if (_text.weekNumberHeader(); as header) {
											{{ header }}
										} @else {
											<span class="sr-only">{{ _text.weekNumberHeaderLabel() }}</span>
										}
									</th>
								}
								@for (weekday of grid.weekdays(); track $index) {
									<th
										brnCalendarWeekday
										class="text-muted-foreground flex-1 rounded-(--cell-radius) text-[0.8rem] font-normal select-none"
										[attr.abbr]="_text.weekdayName(weekday, 'long')"
									>
										{{ _text.weekdayName(weekday, 'header') }}
									</th>
								}
							</tr>
						</thead>
						<tbody>
							@for (week of grid.weeks(); track $index) {
								<tr class="mt-2 flex w-full">
									@if (showWeekNumber()) {
										<td
											#number="brnCalendarWeekNumber"
											[brnCalendarWeekNumber]="week"
											[class]="_ui.weekNumber"
											[attr.aria-label]="_text.weekNumberLabel(number.weekNumber())"
										>
											<div [class]="_ui.weekNumberContent">{{ _text.weekNumber(number.weekNumber()) }}</div>
										</td>
									}
									@for (day of week; track _root.key(day)) {
										<td [brnCalendarCell]="day" [class]="_cellClass()">
											<button [brnCalendarDay]="day" [class]="_ui.day" [attr.aria-label]="_text.dayLabel(month, day)">
												{{ _text.day(day) }}
											</button>
										</td>
									}
								</tr>
							}
						</tbody>
					</table>
				</div>
			}
		</div>
	`,
})
export class HlmCalendar<D> {
	protected readonly _root = inject<BrnCalendarRoot<D>>(BrnCalendarRoot, { self: true });
	protected readonly _dates = injectDateAdapter<D>();
	protected readonly _config = injectBrnCalendarConfig();

	/** A label, or native selects for the month, the year or both. */
	public readonly captionLayout = input<HlmCalendarCaptionLayout | undefined, BrnUnset<HlmCalendarCaptionLayout>>(
		undefined,
		{ transform: brnOptional },
	);
	/** The locale of the month, weekday and day names. */
	public readonly locale = input<string | undefined, BrnUnset<string>>(undefined, { transform: brnOptional });

	/** The language the calendar is read in. The locale when it is not set. */
	public readonly lang = input<string | undefined, BrnUnset<string>>(undefined, { transform: brnOptional });

	/** How a weekday is named in the header: its first two letters, or the narrow or short name of the locale. */
	public readonly weekdayFormat = input<HlmCalendarWeekdayFormat | undefined, BrnUnset<HlmCalendarWeekdayFormat>>(
		undefined,
		{ transform: brnOptional },
	);

	/** The numbering system of the numbers. Not set: Latin digits, and the digits of the locale in its texts. */
	public readonly numerals = input<HlmCalendarNumerals | undefined, BrnUnset<HlmCalendarNumerals>>(undefined, {
		transform: brnOptional,
	});

	/** Shows the number of each week in a column before the days. */
	public readonly showWeekNumber = input<boolean | undefined, unknown>(undefined, { transform: brnOptionalBoolean });

	/** Labels of the buttons and selects that replace the configured ones, and functions that name a grid or a day. */
	public readonly labels = input<HlmCalendarLabelsInput<D> | undefined, BrnUnset<HlmCalendarLabelsInput<D>>>(
		undefined,
		{ transform: brnOptional },
	);

	/** Functions that replace the text of the caption and of a day. Each gets the date, the locale and the adapter. */
	public readonly formatters = input<
		Partial<HlmCalendarFormatters<D>> | undefined,
		BrnUnset<Partial<HlmCalendarFormatters<D>>>
	>(undefined, { transform: brnOptional });

	/** Where the previous and next buttons sit: around the caption, or together after it. Not set: before the months. */
	public readonly navLayout = input<HlmCalendarNavLayout | undefined, BrnUnset<HlmCalendarNavLayout>>(undefined, {
		transform: brnOptional,
	});

	/** Shows the months from the last to the first. */
	public readonly reverseMonths = input<boolean | undefined, unknown>(undefined, { transform: brnOptionalBoolean });

	/** Lists the years of the year select from the last to the first. */
	public readonly reverseYears = input<boolean | undefined, unknown>(undefined, { transform: brnOptionalBoolean });

	public readonly settings = injectHlmCalendarSettings({
		captionLayout: this.captionLayout,
		locale: this.locale,
		weekdayFormat: this.weekdayFormat,
		numerals: this.numerals,
		labels: this.labels,
	});

	protected readonly _shownMonths = computed(() => {
		if (this._root.view() !== 'days') return [];
		return this.reverseMonths() === true ? [...this._root.months()].reverse() : this._root.months();
	});
	protected readonly _previousLabel = computed(() =>
		hlmCalendarNavigationLabel(this.settings, this._root.view(), 'previous'),
	);
	protected readonly _nextLabel = computed(() => hlmCalendarNavigationLabel(this.settings, this._root.view(), 'next'));
	protected readonly _viewHeading = computed(() => {
		const { start, end } = this._root.viewYears();
		const first = this._text.number(start);
		return start === end ? String(first) : `${first} – ${this._text.number(end)}`;
	});

	protected readonly _text = hlmCalendarTexts<D>({
		settings: this.settings,
		dates: this._dates,
		formatters: this.formatters,
		labels: this.labels,
		marks: (month, date) => this._root.marks(month, date),
	});

	protected readonly _ui = HLM_CALENDAR_UI_CLASSES;
	protected readonly _class = computed(() => HLM_CALENDAR_LAYOUT_CLASSES[this.navLayout() ?? 'before']);
	protected readonly _captionClass = computed(() => hlmCalendarCaptionClass(this.settings.captionLayout()));
	protected readonly _cellClass = computed(() =>
		this.showWeekNumber() === true ? HLM_CALENDAR_CELL_AFTER_WEEK_NUMBER_CLASS : HLM_CALENDAR_CELL_CLASS,
	);

	constructor() {
		classes(() => HLM_CALENDAR_ROOT_CLASS);
	}
}
