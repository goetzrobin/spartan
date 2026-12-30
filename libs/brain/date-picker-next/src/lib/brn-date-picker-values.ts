import { computed, isDevMode, untracked } from '@angular/core';
import {
	brnCalendarReachOf,
	type BrnCalendarSelection,
	brnCalendarSelectionOf,
	brnCalendarSubmission,
	brnCalendarSupports,
	brnCalendarValidLimits,
	brnCalendarValidValue,
	type BrnCalendarValue,
} from '@spartan-ng/brain/calendar-next';
import type { BrnDateAdapter, BrnDateAdapterInZone } from '@spartan-ng/brain/date-time';
import type { BrnFormControlRef } from '@spartan-ng/brain/form-control-next';
import { BRN_DATE_PICKER_DEFAULTS, type BrnDatePickerFormat } from './brn-date-picker-config';
import type { BrnDatePickerOptions } from './brn-date-picker-options';
import {
	brnDatePickerAllowed,
	brnDatePickerCompletes,
	brnDatePickerDates,
	brnDatePickerJoined,
	brnDatePickerParsed,
	brnRequireDatePickerSeparator,
} from './brn-date-picker-selection';
import { brnSameWallDate, brnSameWallDay, brnSameWallTime } from './brn-date-picker-wall';
import type { BrnDatePickerTextContext } from './model/brn-date-picker-text-model';

export class BrnDatePickerValues<D> {
	private readonly _dates = computed(() => {
		const zone = this.options.timeZone();
		return zone === undefined ? this._plain : this._inZone(zone);
	});
	private readonly _limits = computed(() => {
		const dates = this._dates();
		const limits = brnCalendarValidLimits(dates, this.options);
		return {
			dates,
			min: limits.min() ?? null,
			max: limits.max() ?? null,
			...brnCalendarReachOf(dates, limits.startMonth() ?? null, limits.endMonth() ?? null),
			dateDisabled: limits.dateDisabled() ?? false,
			dateHidden: limits.dateHidden() ?? false,
		};
	});
	private readonly _value = computed(() => brnCalendarValidValue(this._dates(), this.control.value()));
	public readonly selection = computed(() => this._selectionOf(this.control.value()));
	public readonly dates = computed(() => brnDatePickerDates(this.selection()));
	public readonly context = computed<BrnDatePickerTextContext<BrnCalendarValue<D>>>(() => ({
		value: this.dates().length === 0 ? null : this._value(),
		outOfRange: this.options.outOfRange(),
		disabled: this.control.disabled(),
		readOnly: this.control.readonly(),
		openOnClick: this.options.openOnClick(),
		closeOnSelect: this.options.closeOnSelect(),
		parse: (text) =>
			brnDatePickerParsed(
				this._limits(),
				this.options.mode(),
				text,
				(part) => this._parsedDate(part),
				this.options.editSeparator(),
			),
		inRange: (value) => brnDatePickerAllowed(this._limits(), this._selectionOf(value)),
		displayText: (value) =>
			brnDatePickerJoined(
				this._selectionOf(value),
				this._formatted(this.options.displayFormat()),
				this.options.displaySeparator(),
			),
		editText: (value) =>
			brnDatePickerJoined(this._selectionOf(value), (date) => this._editDate(date), this.options.editSeparator()),
	}));
	public readonly submission = computed(() => brnCalendarSubmission(this._dates(), this.selection()));

	constructor(
		private readonly control: BrnFormControlRef<BrnCalendarValue<D>>,
		private readonly options: BrnDatePickerOptions<D>,
		private readonly _plain: BrnDateAdapter<D>,
		private readonly _inZone: BrnDateAdapterInZone<D>,
	) {}

	public completes(value: BrnCalendarValue<D>): boolean {
		return brnDatePickerCompletes(this._limits(), untracked(this.selection), this._selectionOf(value));
	}

	public checkEditFormat(): void {
		untracked(() => {
			if (this.options.mode() !== 'single') this._editDate(this._dates().now());
		});
	}

	public parses(): boolean {
		return this.options.parse() !== BRN_DATE_PICKER_DEFAULTS.parse || this._plain.now() instanceof Date;
	}

	private _editDate(date: D): string {
		const text = this._formatted(this.options.editFormat())(date);
		if (isDevMode()) brnRequireDatePickerSeparator(this.options.mode(), text, this.options.editSeparator());
		return text;
	}

	private _selectionOf(value: BrnCalendarValue<D>): BrnCalendarSelection<D> {
		return brnCalendarSelectionOf(
			{
				mode: this.options.mode(),
				required: this.control.required(),
				min: this.options.minSelected() ?? 0,
				max: this.options.maxSelected() ?? null,
				excludeDisabled: this.options.excludeDisabled(),
				resetOnSelect: false,
			},
			brnCalendarValidValue(this._dates(), value),
		);
	}

	private _parsedDate(text: string): D | null {
		const typed = this.options.parse()(text) ?? null;
		if (typed === null || Number.isNaN(this._plain.getTime(typed))) return null;
		const dates = this._dates();
		const date = dates === this._plain ? typed : brnSameWallDay(this._plain, dates, typed);
		const kept = brnSameWallDate(this._plain, typed, dates, date);
		return kept && brnCalendarSupports({ dates, supported: this._limits().supported }, date) ? date : null;
	}

	private _formatted(format: BrnDatePickerFormat<D>): BrnDatePickerFormat<D> {
		const dates = this._dates();
		return dates === this._plain ? format : (date) => format(brnSameWallTime(dates, this._plain, date));
	}
}
