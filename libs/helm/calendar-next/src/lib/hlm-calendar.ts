import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, viewChildren } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronLeft, lucideChevronRight } from '@ng-icons/lucide';
import {
	BrnCalendarImports,
	BrnCalendarMonth,
	BrnCalendarRoot,
	injectBrnCalendarConfig,
} from '@spartan-ng/brain/calendar-next';
import { brnOptional, brnOptionalBoolean, type BrnUnset } from '@spartan-ng/brain/core';
import { classes } from '@spartan-ng/helm/utils';
import { HlmCalendarCaptionSelects } from './hlm-calendar-caption-selects';
import { HlmCalendarGrid, type HlmCalendarModifiersClassNames } from './hlm-calendar-grid';
import {
	HLM_CALENDAR_LAYOUT_CLASSES,
	HLM_CALENDAR_ROOT_CLASS,
	HLM_CALENDAR_UI_CLASSES,
	hlmCalendarCaptionClass,
	hlmCalendarRaised,
} from './hlm-calendar.classes';
import { hlmCalendarTexts, type HlmCalendarFormatters, type HlmCalendarLabelsInput } from './hlm-calendar.formats';
import type { HlmCalendarNumerals } from './hlm-calendar.numerals';
import {
	hlmCalendarNavigationLabel,
	injectHlmCalendarSettings,
	provideHlmCalendarConfigLayer,
	type HlmCalendarCaptionLayout,
	type HlmCalendarNavLayout,
	type HlmCalendarSystem,
	type HlmCalendarWeekdayFormat,
} from './hlm-calendar.token';

@Component({
	selector: 'hlm-calendar',
	exportAs: 'hlmCalendar',
	imports: [BrnCalendarImports, HlmCalendarCaptionSelects, HlmCalendarGrid, NgIcon, NgTemplateOutlet],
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
				'startMonth',
				'endMonth',
				'dateHidden',
				'showOutsideDays',
				'modifiers',
				'today',
				'defaultFocusedDate',
				'month',
				'timeZone',
				'weekStartsOn',
				'firstWeekContainsDate',
				'ISOWeek',
				'numberOfMonths',
				'pagedNavigation',
				'disableNavigation',
				'fixedWeeks',
				'preserveTime',
				'homeEndScope',
				'tabStop',
				'monthPickFocus',
				'minSelected',
				'maxSelected',
				'excludeDisabled',
				'resetOnSelect',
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
		'[style.isolation]': '_sliding() ? "isolate" : null',
	},
	template: `
		<brn-calendar-inputs />
		<ng-template #previous>
			<button
				brnCalendarPreviousMonth
				[class]="_class().previous"
				[style]="_raised()"
				[attr.aria-label]="_previousLabel()"
			>
				<ng-icon name="lucideChevronLeft" class="spartan-rtl-flip" />
			</button>
		</ng-template>
		<ng-template #next>
			<button brnCalendarNextMonth [class]="_class().next" [style]="_raised()" [attr.aria-label]="_nextLabel()">
				<ng-icon name="lucideChevronRight" class="spartan-rtl-flip" />
			</button>
		</ng-template>
		<ng-template #nav>
			<nav
				[class]="_class().nav"
				[style]="_sliding() ? 'z-index: 1; pointer-events: none' : null"
				[attr.aria-label]="settings.navLabel()"
			>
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
									{{ _text.monthName(cell.date) }}
								</button>
							} @else {
								<button [brnCalendarYearCell]="cell" [class]="_ui.viewCell">{{ _text.number(cell.value) }}</button>
							}
						}
					</div>
				</div>
			}
			@for (month of _shownMonths(); track $index) {
				<div [brnCalendarMonth]="month" [animate]="animate() === true" [class]="_class().month">
					<ng-container [ngTemplateOutlet]="navLayout() === 'around' && $first ? previous : null" />
					<div brnCalendarMotionPart="caption" [class]="_class().caption">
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
					<table
						hlm-calendar-grid
						[month]="month"
						[text]="_text"
						[showWeekNumber]="showWeekNumber() === true"
						[modifiersClassNames]="modifiersClassNames()"
					></table>
				</div>
			}
		</div>
	`,
})
export class HlmCalendar<D> {
	protected readonly _root = inject<BrnCalendarRoot<D>>(BrnCalendarRoot, { self: true });
	protected readonly _config = injectBrnCalendarConfig();

	/** A label, or native selects for the month, the year or both. */
	public readonly captionLayout = input<HlmCalendarCaptionLayout | undefined, BrnUnset<HlmCalendarCaptionLayout>>(
		undefined,
		{ transform: brnOptional },
	);
	/** The locale of the month, weekday and day names. */
	public readonly locale = input<string | undefined, BrnUnset<string>>(undefined, { transform: brnOptional });

	/** The calendar the months and years are named in. Provide the date adapter of the same calendar. */
	public readonly calendar = input<HlmCalendarSystem | undefined, BrnUnset<HlmCalendarSystem>>(undefined, {
		transform: brnOptional,
	});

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

	/** A class for the cell of each day that matches the modifier of that name. */
	public readonly modifiersClassNames = input<
		HlmCalendarModifiersClassNames | undefined,
		BrnUnset<HlmCalendarModifiersClassNames>
	>(undefined, { transform: brnOptional });

	/**
	 * Labels of the buttons and selects that replace the configured ones, and functions that name a grid or a day.
	 * Each calendar has a nav landmark named by `navLabel`: give two calendars on one page different `navLabel`s,
	 * since landmarks of the same kind need unique names.
	 */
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

	/** Slides the old month out and the new one in. Not while a day has the focus, not with reduced motion, and not when an untouched calendar follows its value. */
	public readonly animate = input<boolean | undefined, unknown>(undefined, { transform: brnOptionalBoolean });

	private readonly _months = viewChildren(BrnCalendarMonth);
	protected readonly _sliding = computed(() => this._months().some((month) => month.motion() !== null));
	protected readonly _raised = computed(() => (this._sliding() ? hlmCalendarRaised(this.navLayout()) : null));

	public readonly settings = injectHlmCalendarSettings({
		captionLayout: this.captionLayout,
		locale: this.locale,
		calendar: this.calendar,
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
		dates: () => this._root.dates(),
		formatters: this.formatters,
		labels: this.labels,
		marks: (month, date) => this._root.marks(month, date),
	});

	protected readonly _ui = HLM_CALENDAR_UI_CLASSES;
	protected readonly _class = computed(() => HLM_CALENDAR_LAYOUT_CLASSES[this.navLayout() ?? 'before']);
	protected readonly _captionClass = computed(() => hlmCalendarCaptionClass(this.settings.captionLayout()));

	constructor() {
		classes(() => HLM_CALENDAR_ROOT_CLASS);
	}
}
