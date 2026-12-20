import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronDown } from '@ng-icons/lucide';
import {
	BrnCalendarMonthSelect,
	BrnCalendarRoot,
	BrnCalendarYearSelect,
	type BrnCalendarConfig,
} from '@spartan-ng/brain/calendar-next';
import { hlmCalendarCaptionClass } from './hlm-calendar.classes';
import type { HlmCalendarTexts } from './hlm-calendar.formats';
import type { HlmCalendarTextSettings } from './hlm-calendar.token';

/** The month and the year select of one month of hlm-calendar, in the order of the locale. */
@Component({
	selector: 'hlm-calendar-caption-selects',
	imports: [BrnCalendarMonthSelect, BrnCalendarYearSelect, NgIcon, NgTemplateOutlet],
	viewProviders: [provideIcons({ lucideChevronDown })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<ng-template #monthPart>
			@if (_showsMonthSelect()) {
				<span class="spartan-calendar-dropdown-root relative rounded-(--cell-radius)">
					<select
						brnCalendarMonthSelect
						#months="brnCalendarMonthSelect"
						class="bg-popover absolute inset-0 opacity-0"
						[month]="month()"
						[attr.aria-label]="settings().monthSelectLabel()"
					>
						@for (option of months.options(); track option.value) {
							<option [value]="option.value" [selected]="option.selected" [disabled]="option.disabled">
								{{ text().monthName(option.value) }}
							</option>
						}
					</select>
					<span [class]="_captionClass()" aria-hidden="true">
						{{ text().monthName(months.value()) }}
						<ng-icon name="lucideChevronDown" />
					</span>
				</span>
			} @else {
				<span class="font-medium select-none">{{ text().monthName(_dates().getMonth(month())) }}</span>
			}
		</ng-template>
		<ng-template #yearPart>
			@if (_showsYearSelect()) {
				<span class="spartan-calendar-dropdown-root relative rounded-(--cell-radius)">
					<select
						brnCalendarYearSelect
						#years="brnCalendarYearSelect"
						class="bg-popover absolute inset-0 opacity-0"
						[month]="month()"
						[yearsBefore]="config().yearsBefore"
						[yearsAfter]="config().yearsAfter"
						[attr.aria-label]="settings().yearSelectLabel()"
					>
						@for (option of _yearOptions(years.options()); track option.value) {
							<option [value]="option.value" [selected]="option.selected" [disabled]="option.disabled">
								{{ text().number(option.value) }}
							</option>
						}
					</select>
					<span [class]="_captionClass()" aria-hidden="true">
						{{ text().number(years.value()) }}
						<ng-icon name="lucideChevronDown" />
					</span>
				</span>
			} @else {
				<span class="font-medium select-none">{{ text().number(_dates().getYear(month())) }}</span>
			}
		</ng-template>
		<ng-container [ngTemplateOutlet]="text().yearFirst() ? yearPart : monthPart" />
		<ng-container [ngTemplateOutlet]="text().yearFirst() ? monthPart : yearPart" />
	`,
})
export class HlmCalendarCaptionSelects<D> {
	private readonly _root = inject<BrnCalendarRoot<D>>(BrnCalendarRoot);
	protected readonly _dates = computed(() => this._root.dates());

	/** The shown month the selects belong to. */
	public readonly month = input.required<D>();
	public readonly text = input.required<HlmCalendarTexts<D>>();
	public readonly settings = input.required<HlmCalendarTextSettings>();
	public readonly config = input.required<BrnCalendarConfig>();
	/** Lists the years from the last to the first. */
	public readonly reverseYears = input<boolean | undefined>(undefined);

	protected readonly _showsMonthSelect = computed(() => this.settings().captionLayout() !== 'dropdown-years');
	protected readonly _showsYearSelect = computed(() => this.settings().captionLayout() !== 'dropdown-months');
	protected readonly _captionClass = computed(() => hlmCalendarCaptionClass(this.settings().captionLayout()));

	protected _yearOptions<Option>(options: readonly Option[]): readonly Option[] {
		return this.reverseYears() === true ? [...options].reverse() : options;
	}
}
