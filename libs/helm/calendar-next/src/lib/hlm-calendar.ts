import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronDown, lucideChevronLeft, lucideChevronRight } from '@ng-icons/lucide';
import {
	type BrnCalendarDayMarks,
	BrnCalendarImports,
	BrnCalendarRoot,
	injectBrnCalendarConfig,
} from '@spartan-ng/brain/calendar-next';
import { brnOptional, type BrnUnset } from '@spartan-ng/brain/core';
import { injectDateAdapter } from '@spartan-ng/brain/date-time';
import { buttonVariants } from '@spartan-ng/helm/button-next';
import { classes, hlm } from '@spartan-ng/helm/utils';
import {
	type HlmCalendarCaptionLayout,
	type HlmCalendarWeekdayFormat,
	injectHlmCalendarSettings,
	provideHlmCalendarConfigLayer,
} from './hlm-calendar.token';

const UTC = 'UTC';

@Component({
	selector: 'hlm-calendar',
	exportAs: 'hlmCalendar',
	imports: [BrnCalendarImports, NgIcon],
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
				'weekStartsOn',
				'numberOfMonths',
				'minSelected',
				'maxSelected',
				'dir',
			],
			outputs: ['focusedDateChange', 'monthChange'],
		},
	],
	host: {
		'data-slot': 'calendar',
		class: 'block w-fit',
	},
	template: `
		<brn-calendar-inputs />
		<div class="relative flex flex-col gap-4 md:flex-row">
			<nav class="absolute inset-x-0 top-0 flex w-full items-center justify-between gap-1">
				<button brnCalendarPreviousMonth [class]="_navClass" [attr.aria-label]="settings.previousMonthLabel()">
					<ng-icon name="lucideChevronLeft" class="spartan-rtl-flip" />
				</button>
				<button brnCalendarNextMonth [class]="_navClass" [attr.aria-label]="settings.nextMonthLabel()">
					<ng-icon name="lucideChevronRight" class="spartan-rtl-flip" />
				</button>
			</nav>
			@for (month of _root.months(); track _root.monthKey(month)) {
				<div class="flex w-full flex-col gap-4">
					<div class="flex h-(--cell-size) w-full items-center justify-center px-(--cell-size)">
						@if (settings.captionLayout() === 'label') {
							<span brnCalendarLabel [class]="_captionClass()" [month]="month">
								{{ _caption(month) }}
							</span>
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
										@let marks = _root.marks(month, day);
										<td [brnCalendarCell]="day" [class]="_cellClass" [attr.data-focused]="_focused(marks) ? '' : null">
											<button
												[brnCalendarDay]="day"
												[class]="_dayClass"
												[attr.data-selected-single]="_selectedSingle(marks) ? 'true' : null"
												[attr.aria-label]="_dayLabel(day)"
											>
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

	/** How a weekday is named in the header: its first two letters, or the narrow or short name of the locale. */
	public readonly weekdayFormat = input<HlmCalendarWeekdayFormat | undefined, BrnUnset<HlmCalendarWeekdayFormat>>(
		undefined,
		{ transform: brnOptional },
	);

	public readonly settings = injectHlmCalendarSettings({
		captionLayout: this.captionLayout,
		locale: this.locale,
		weekdayFormat: this.weekdayFormat,
	});

	protected readonly _showsMonthSelect = computed(() => this.settings.captionLayout() !== 'dropdown-years');
	protected readonly _showsYearSelect = computed(() => this.settings.captionLayout() !== 'dropdown-months');

	private readonly _captionFormat = computed(
		() => new Intl.DateTimeFormat(this.settings.locale(), { month: 'long', year: 'numeric', timeZone: UTC }),
	);
	private readonly _monthFormat = computed(
		() => new Intl.DateTimeFormat(this.settings.locale(), { month: 'short', timeZone: UTC }),
	);
	private readonly _weekdayFormats = computed(() => ({
		long: new Intl.DateTimeFormat(this.settings.locale(), { weekday: 'long', timeZone: UTC }),
		header: new Intl.DateTimeFormat(this.settings.locale(), {
			weekday: this.settings.weekdayFormat() === 'narrow' ? 'narrow' : 'short',
			timeZone: UTC,
		}),
	}));
	private readonly _dayFormat = computed(
		() => new Intl.DateTimeFormat(this.settings.locale(), { dateStyle: 'full', timeZone: UTC }),
	);

	protected readonly _navClass = hlm(
		buttonVariants({ variant: 'ghost' }),
		'size-(--cell-size) p-0 select-none aria-disabled:opacity-50',
	);

	protected readonly _captionClass = computed(() =>
		hlm(
			'font-medium select-none',
			this.settings.captionLayout() === 'label'
				? 'text-sm'
				: 'spartan-calendar-caption-label [&>ng-icon]:text-muted-foreground flex items-center gap-1 rounded-(--cell-radius) text-sm [&>ng-icon]:text-[length:--spacing(3.5)]',
		),
	);

	protected readonly _cellClass =
		'group/day data-outside:text-muted-foreground data-outside:aria-selected:text-muted-foreground data-disabled:text-muted-foreground data-range-end:bg-muted data-range-end:after:bg-muted data-range-start:bg-muted data-range-start:after:bg-muted data-today:bg-muted data-today:text-foreground relative aspect-square h-full w-full rounded-(--cell-radius) p-0 text-center select-none data-disabled:opacity-50 data-range-end:relative data-range-end:isolate data-range-end:z-0 data-range-end:rounded-e-(--cell-radius) data-range-end:after:absolute data-range-end:after:inset-y-0 data-range-end:after:start-0 data-range-end:after:w-4 data-range-middle:rounded-none data-range-start:relative data-range-start:isolate data-range-start:z-0 data-range-start:rounded-s-(--cell-radius) data-range-start:after:absolute data-range-start:after:inset-y-0 data-range-start:after:end-0 data-range-start:after:w-4 data-today:rounded-(--cell-radius) data-today:data-[selected]:rounded-none [&:first-child[aria-selected=true]_button]:rounded-s-(--cell-radius) [&:last-child[aria-selected=true]_button]:rounded-e-(--cell-radius)';

	protected readonly _dayClass = hlm(
		buttonVariants({ variant: 'ghost', size: 'icon' }),
		'data-range-end:bg-primary data-range-end:text-primary-foreground data-range-middle:bg-muted data-range-middle:text-foreground data-range-start:bg-primary data-range-start:text-primary-foreground data-[selected-single=true]:bg-primary data-[selected-single=true]:text-primary-foreground group-data-focused/day:border-ring group-data-focused/day:ring-ring/50 dark:hover:text-foreground relative isolate z-10 flex aspect-square size-auto w-full min-w-(--cell-size) flex-col gap-1 border-0 leading-none font-normal group-data-focused/day:relative group-data-focused/day:z-10 group-data-focused/day:ring-[3px] data-range-end:rounded-(--cell-radius) data-range-end:rounded-e-(--cell-radius) data-range-middle:rounded-none data-range-start:rounded-(--cell-radius) data-range-start:rounded-s-(--cell-radius) [&>span]:text-xs [&>span]:opacity-70',
	);

	constructor() {
		classes(
			() =>
				'spartan-calendar group/calendar bg-background in-data-[slot=card-content]:bg-transparent in-data-[slot=popover-content]:bg-transparent',
		);
	}

	protected _caption(month: D): string {
		return this._captionFormat().format(Date.UTC(this._dates.getYear(month), this._dates.getMonth(month), 1));
	}

	protected _monthName(month: number): string {
		return this._monthFormat().format(Date.UTC(2024, month, 1));
	}

	protected _weekdayName(weekday: D, width: 'long' | 'header'): string {
		const name = this._weekdayFormats()[width].format(Date.UTC(2024, 0, 7 + this._dates.getDay(weekday)));
		return width === 'header' && this.settings.weekdayFormat() === 'two-letters' ? name.slice(0, 2) : name;
	}

	protected _dayLabel(day: D): string {
		return this._dayFormat().format(
			Date.UTC(this._dates.getYear(day), this._dates.getMonth(day), this._dates.getDate(day)),
		);
	}

	protected _focused(marks: BrnCalendarDayMarks): boolean {
		return this._root.state().kind === 'active' && marks.tabStop;
	}

	protected _selectedSingle(marks: BrnCalendarDayMarks): boolean {
		return marks.selected && !marks.rangeStart && !marks.rangeEnd;
	}
}
