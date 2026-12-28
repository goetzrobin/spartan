import { computed, Directive, inject, input } from '@angular/core';
import { type BrnDecision, brnOptional, type BrnProgramOutcome, type BrnUnset } from '@spartan-ng/brain/core';
import { brnCalendarOptionalNumber, injectBrnCalendarYearSettings } from './brn-calendar-config';
import { BRN_CALENDAR, brnCalendarPartMonth, type BrnCalendarRef } from './brn-calendar-token';
import { brnCalendarMonthOptions, brnCalendarMonthPosition, brnCalendarYearOptions } from './model/brn-calendar-views';

function pickedOf(event: Event): number | null {
	if (!(event.target instanceof HTMLSelectElement)) return null;
	const picked = Number(event.target.value);
	return event.target.value !== '' && Number.isInteger(picked) ? picked : null;
}

function show(event: Event, value: number): void {
	if (event.target instanceof HTMLSelectElement) event.target.value = String(value);
}

@Directive({
	selector: '[brnCalendarMonthSelect]',
	exportAs: 'brnCalendarMonthSelect',
	host: {
		'[attr.disabled]': '_calendar.navigationDisabled() ? "" : null',
		'[attr.data-disabled]': '_calendar.navigationDisabled() ? "" : null',
		'(change)': '_changed($event)',
	},
})
export class BrnCalendarMonthSelect<D> {
	protected readonly _calendar = inject(BRN_CALENDAR) as BrnCalendarRef<D>;

	public readonly monthInput = input<D | undefined, BrnUnset<D>>(undefined, { alias: 'month', transform: brnOptional });

	public readonly month = computed(() => brnCalendarPartMonth(this._calendar, this.monthInput()));
	public readonly position = computed(() =>
		brnCalendarMonthPosition(this._calendar.context(), this._calendar.months(), this.month()),
	);
	public readonly options = computed(() => brnCalendarMonthOptions(this._calendar.context(), this.month()));
	public readonly value = computed(() => this._calendar.context().dates.getMonth(this.month()));

	public pick(month: number): BrnProgramOutcome<BrnDecision> | null {
		const position = this.position();
		return position === null ? null : this._calendar.send({ type: 'month-picked', month, position });
	}

	protected _changed(event: Event): void {
		const picked = pickedOf(event);
		if (picked === null) return;
		this.pick(picked);
		show(event, this.value());
	}
}

@Directive({
	selector: '[brnCalendarYearSelect]',
	exportAs: 'brnCalendarYearSelect',
	host: {
		'[attr.disabled]': '_calendar.navigationDisabled() ? "" : null',
		'[attr.data-disabled]': '_calendar.navigationDisabled() ? "" : null',
		'(change)': '_changed($event)',
	},
})
export class BrnCalendarYearSelect<D> {
	protected readonly _calendar = inject(BRN_CALENDAR) as BrnCalendarRef<D>;

	public readonly monthInput = input<D | undefined, BrnUnset<D>>(undefined, { alias: 'month', transform: brnOptional });
	public readonly yearsBeforeInput = input<number | undefined, unknown>(undefined, {
		alias: 'yearsBefore',
		transform: brnCalendarOptionalNumber,
	});
	public readonly yearsAfterInput = input<number | undefined, unknown>(undefined, {
		alias: 'yearsAfter',
		transform: brnCalendarOptionalNumber,
	});

	public readonly settings = injectBrnCalendarYearSettings({
		yearsBefore: this.yearsBeforeInput,
		yearsAfter: this.yearsAfterInput,
	});
	public readonly month = computed(() => brnCalendarPartMonth(this._calendar, this.monthInput()));
	public readonly position = computed(() =>
		brnCalendarMonthPosition(this._calendar.context(), this._calendar.months(), this.month()),
	);
	public readonly options = computed(() =>
		brnCalendarYearOptions(this._calendar.context(), this.month(), {
			before: this._calendar.limits().startMonth() === undefined ? this.settings.yearsBefore() : null,
			after: this._calendar.limits().endMonth() === undefined ? this.settings.yearsAfter() : null,
		}),
	);
	public readonly value = computed(() => this._calendar.context().dates.getYear(this.month()));

	public pick(year: number): BrnProgramOutcome<BrnDecision> | null {
		const position = this.position();
		return position === null ? null : this._calendar.send({ type: 'year-picked', year, position });
	}

	protected _changed(event: Event): void {
		const picked = pickedOf(event);
		if (picked === null) return;
		this.pick(picked);
		show(event, this.value());
	}
}
