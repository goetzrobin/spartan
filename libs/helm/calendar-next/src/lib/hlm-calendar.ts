import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronDown, lucideChevronLeft, lucideChevronRight } from '@ng-icons/lucide';
import { BrnCalendarImports, BrnCalendarRoot, injectBrnCalendarConfig } from '@spartan-ng/brain/calendar-next';
import { brnOptional, type BrnUnset } from '@spartan-ng/brain/core';
import { injectDateAdapter } from '@spartan-ng/brain/date-time';
import { classes } from '@spartan-ng/helm/utils';
import {
	HLM_CALENDAR_CELL_CLASS,
	HLM_CALENDAR_DAY_BUTTON_CLASS,
	HLM_CALENDAR_LAYOUT_CLASSES,
	HLM_CALENDAR_ROOT_CLASS,
	HLM_CALENDAR_VIEW_CELL_BUTTON_CLASS,
	HLM_CALENDAR_VIEW_TRIGGER_CLASS,
	hlmCalendarCaptionClass,
} from './hlm-calendar.classes';
import { hlmCalendarFormats } from './hlm-calendar.formats';
import {
	hlmCalendarNavigationLabel,
	injectHlmCalendarSettings,
	provideHlmCalendarConfigLayer,
	type HlmCalendarCaptionLayout,
	type HlmCalendarLabels,
	type HlmCalendarNavLayout,
	type HlmCalendarWeekdayFormat,
} from './hlm-calendar.token';

const REFERENCE_YEAR = 2024;
const REFERENCE_SUNDAY = 7;
const TWO_LETTERS = 2;

@Component({
	selector: 'hlm-calendar',
	exportAs: 'hlmCalendar',
	imports: [BrnCalendarImports, NgIcon, NgTemplateOutlet],
	providers: [provideHlmCalendarConfigLayer()],
	viewProviders: [provideIcons({ lucideChevronDown, lucideChevronLeft, lucideChevronRight })],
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
			<nav [class]="_class().nav">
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
						<button brnCalendarViewTrigger="years" [class]="_viewTriggerClass" aria-live="polite">
							{{ _viewHeading() }}
						</button>
					</div>
					<ng-container [ngTemplateOutlet]="navLayout() === 'around' ? next : null" />
					<ng-container [ngTemplateOutlet]="navLayout() === 'after' ? nav : null" />
					<div class="grid grid-cols-4 gap-2">
						@for (cell of _root.viewCells(); track cell.value) {
							@if (_root.view() === 'months') {
								<button [brnCalendarMonthCell]="cell" [class]="_viewCellClass">{{ _monthName(cell.value) }}</button>
							} @else {
								<button [brnCalendarYearCell]="cell" [class]="_viewCellClass">{{ cell.value }}</button>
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
								{{ _caption(month) }}
							</span>
						} @else if (settings.captionLayout() === 'views') {
							<button brnCalendarViewTrigger="years" brnCalendarLabel [class]="_viewTriggerClass" [month]="month">
								{{ _caption(month) }}
							</button>
						} @else {
							<span brnCalendarLabel class="sr-only" [month]="month">{{ _caption(month) }}</span>
							<div class="flex h-(--cell-size) w-full items-center justify-center gap-1.5 text-sm font-medium">
								@if (_showsMonthSelect()) {
									<span class="spartan-calendar-dropdown-root relative rounded-(--cell-radius)">
										<select
											brnCalendarMonthSelect
											#months="brnCalendarMonthSelect"
											class="bg-popover absolute inset-0 opacity-0"
											[month]="month"
											[attr.aria-label]="settings.monthSelectLabel()"
										>
											@for (option of months.options(); track option.value) {
												<option [value]="option.value" [selected]="option.selected" [disabled]="option.disabled">
													{{ _monthName(option.value) }}
												</option>
											}
										</select>
										<span [class]="_captionClass()" aria-hidden="true">
											{{ _monthName(months.value()) }}
											<ng-icon name="lucideChevronDown" />
										</span>
									</span>
								} @else {
									<span class="font-medium select-none">{{ _monthName(_dates.getMonth(month)) }}</span>
								}
								@if (_showsYearSelect()) {
									<span class="spartan-calendar-dropdown-root relative rounded-(--cell-radius)">
										<select
											brnCalendarYearSelect
											#years="brnCalendarYearSelect"
											class="bg-popover absolute inset-0 opacity-0"
											[month]="month"
											[yearsBefore]="_config.yearsBefore"
											[yearsAfter]="_config.yearsAfter"
											[attr.aria-label]="settings.yearSelectLabel()"
										>
											@for (option of years.options(); track option.value) {
												<option [value]="option.value" [selected]="option.selected" [disabled]="option.disabled">
													{{ option.value }}
												</option>
											}
										</select>
										<span [class]="_captionClass()" aria-hidden="true">
											{{ years.value() }}
											<ng-icon name="lucideChevronDown" />
										</span>
									</span>
								} @else {
									<span class="font-medium select-none">{{ _dates.getYear(month) }}</span>
								}
							</div>
						}
					</div>
					<ng-container [ngTemplateOutlet]="navLayout() === 'around' && $last ? next : null" />
					<ng-container [ngTemplateOutlet]="navLayout() === 'after' && $last ? nav : null" />
					<table brnCalendarGrid #grid="brnCalendarGrid" class="w-full border-collapse" [month]="month">
						<thead>
							<tr class="flex">
								@for (weekday of grid.weekdays(); track $index) {
									<th
										brnCalendarWeekday
										class="text-muted-foreground flex-1 rounded-(--cell-radius) text-[0.8rem] font-normal select-none"
										[attr.abbr]="_weekdayName(weekday, 'long')"
									>
										{{ _weekdayName(weekday, 'header') }}
									</th>
								}
							</tr>
						</thead>
						<tbody>
							@for (week of grid.weeks(); track $index) {
								<tr class="mt-2 flex w-full">
									@for (day of week; track _root.key(day)) {
										<td [brnCalendarCell]="day" [class]="_cellClass">
											<button [brnCalendarDay]="day" [class]="_dayClass" [attr.aria-label]="_dayLabel(day)">
												{{ _dates.getDate(day) }}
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

	/** Labels of the buttons and selects that replace the configured ones, for a language that changes at runtime. */
	public readonly labels = input<Partial<HlmCalendarLabels> | undefined, BrnUnset<Partial<HlmCalendarLabels>>>(
		undefined,
		{ transform: brnOptional },
	);

	/** Where the previous and next buttons sit: around the caption, or together after it. Not set: before the months. */
	public readonly navLayout = input<HlmCalendarNavLayout | undefined, BrnUnset<HlmCalendarNavLayout>>(undefined, {
		transform: brnOptional,
	});

	public readonly settings = injectHlmCalendarSettings({
		captionLayout: this.captionLayout,
		locale: this.locale,
		weekdayFormat: this.weekdayFormat,
		labels: this.labels,
	});

	protected readonly _shownMonths = computed(() => (this._root.view() === 'days' ? this._root.months() : []));
	protected readonly _previousLabel = computed(() =>
		hlmCalendarNavigationLabel(this.settings, this._root.view(), 'previous'),
	);
	protected readonly _nextLabel = computed(() => hlmCalendarNavigationLabel(this.settings, this._root.view(), 'next'));
	protected readonly _viewHeading = computed(() => {
		const { start, end } = this._root.viewYears();
		return start === end ? String(start) : `${start} – ${end}`;
	});

	protected readonly _showsMonthSelect = computed(() => this.settings.captionLayout() !== 'dropdown-years');
	protected readonly _showsYearSelect = computed(() => this.settings.captionLayout() !== 'dropdown-months');
	private readonly _formats = hlmCalendarFormats(this.settings);

	protected readonly _class = computed(() => HLM_CALENDAR_LAYOUT_CLASSES[this.navLayout() ?? 'before']);
	protected readonly _captionClass = computed(() => hlmCalendarCaptionClass(this.settings.captionLayout()));
	protected readonly _viewTriggerClass = HLM_CALENDAR_VIEW_TRIGGER_CLASS;
	protected readonly _viewCellClass = HLM_CALENDAR_VIEW_CELL_BUTTON_CLASS;
	protected readonly _cellClass = HLM_CALENDAR_CELL_CLASS;
	protected readonly _dayClass = HLM_CALENDAR_DAY_BUTTON_CLASS;

	constructor() {
		classes(() => HLM_CALENDAR_ROOT_CLASS);
	}

	protected _caption(month: D): string {
		return this._formats().caption.format(Date.UTC(this._dates.getYear(month), this._dates.getMonth(month), 1));
	}

	protected _monthName(month: number): string {
		return this._formats().month.format(Date.UTC(REFERENCE_YEAR, month, 1));
	}

	protected _weekdayName(weekday: D, width: 'long' | 'header'): string {
		const name = this._formats()[width].format(
			Date.UTC(REFERENCE_YEAR, 0, REFERENCE_SUNDAY + this._dates.getDay(weekday)),
		);
		return width === 'header' && this.settings.weekdayFormat() === 'two-letters' ? name.slice(0, TWO_LETTERS) : name;
	}

	protected _dayLabel(day: D): string {
		return this._formats().day.format(
			Date.UTC(this._dates.getYear(day), this._dates.getMonth(day), this._dates.getDate(day)),
		);
	}
}
