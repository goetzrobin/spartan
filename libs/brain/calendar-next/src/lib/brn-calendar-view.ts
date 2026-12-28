import { computed, Directive, inject, input } from '@angular/core';
import { brnDefaultButtonType, type BrnTextDirection } from '@spartan-ng/brain/core';
import { brnCalendarModifiersOf } from './brn-calendar-day';
import { BRN_CALENDAR, type BrnCalendarRef } from './brn-calendar-token';
import type { BrnCalendarEvent, BrnCalendarView } from './model/brn-calendar-model';
import type { BrnCalendarViewCell } from './model/brn-calendar-view-cells';

function cellKeyPressed<D>(event: KeyboardEvent, direction: BrnTextDirection, cell: D): BrnCalendarEvent<D, Event> {
	return {
		type: 'cell-key-pressed',
		key: event.key,
		repeat: event.repeat,
		modifiers: brnCalendarModifiersOf(event),
		direction,
		cell,
		cause: event,
	};
}

@Directive({
	selector: 'button[brnCalendarViewTrigger]',
	exportAs: 'brnCalendarViewTrigger',
	host: {
		'[disabled]': 'disabled()',
		'[attr.data-disabled]': 'disabled() ? "" : null',
		'[attr.data-view]': '_calendar.view()',
		'(click)': '_pressed()',
	},
})
export class BrnCalendarViewTrigger<D> {
	protected readonly _calendar = inject(BRN_CALENDAR) as BrnCalendarRef<D>;

	public readonly view = input.required<BrnCalendarView>({ alias: 'brnCalendarViewTrigger' });

	public readonly disabled = computed(
		() =>
			this._calendar.disabled() ||
			this._calendar.view() === this.view() ||
			(this.view() !== 'days' && this._calendar.navigationDisabled()),
	);

	constructor() {
		brnDefaultButtonType();
	}

	protected _pressed(): void {
		const view = this.view();
		this._calendar.send(view === 'days' ? { type: 'view-closed' } : { type: 'view-opened', view });
	}
}

@Directive({
	selector: 'button[brnCalendarMonthCell]',
	exportAs: 'brnCalendarMonthCell',
	host: {
		'[attr.data-brn-calendar-cell]': '_key()',
		'[attr.data-brn-calendar-root]': '_calendar.daysMark',
		'data-brn-calendar-view': 'months',
		'[attr.tabindex]': 'cell().tabStop ? 0 : -1',
		'[disabled]': 'cell().disabled',
		'[attr.aria-pressed]': 'cell().selected',
		'[attr.data-selected]': 'cell().selected ? "" : null',
		'[attr.data-today]': 'cell().today ? "" : null',
		'[attr.data-disabled]': 'cell().disabled ? "" : null',
		'(click)': '_pressed()',
		'(keydown)': '_keyPressed($event)',
		'(focus)': '_focused()',
	},
})
export class BrnCalendarMonthCell<D> {
	protected readonly _calendar = inject(BRN_CALENDAR) as BrnCalendarRef<D>;

	public readonly cell = input.required<BrnCalendarViewCell<D>>({ alias: 'brnCalendarMonthCell' });

	protected readonly _key = computed(() => this._calendar.key(this.cell().date));

	constructor() {
		brnDefaultButtonType();
	}

	protected _pressed(): void {
		this._calendar.send({ type: 'month-cell-pressed', month: this.cell().date });
	}

	protected _keyPressed(event: KeyboardEvent): void {
		this._calendar.send(cellKeyPressed(event, this._calendar.direction(), this.cell().date));
	}

	protected _focused(): void {
		this._calendar.send({ type: 'cell-focused', cell: this.cell().date });
	}
}

@Directive({
	selector: 'button[brnCalendarYearCell]',
	exportAs: 'brnCalendarYearCell',
	host: {
		'[attr.data-brn-calendar-cell]': '_key()',
		'[attr.data-brn-calendar-root]': '_calendar.daysMark',
		'data-brn-calendar-view': 'years',
		'[attr.tabindex]': 'cell().tabStop ? 0 : -1',
		'[disabled]': 'cell().disabled',
		'[attr.aria-pressed]': 'cell().selected',
		'[attr.data-selected]': 'cell().selected ? "" : null',
		'[attr.data-today]': 'cell().today ? "" : null',
		'[attr.data-disabled]': 'cell().disabled ? "" : null',
		'(click)': '_pressed()',
		'(keydown)': '_keyPressed($event)',
		'(focus)': '_focused()',
	},
})
export class BrnCalendarYearCell<D> {
	protected readonly _calendar = inject(BRN_CALENDAR) as BrnCalendarRef<D>;

	public readonly cell = input.required<BrnCalendarViewCell<D>>({ alias: 'brnCalendarYearCell' });

	protected readonly _key = computed(() => this._calendar.key(this.cell().date));

	constructor() {
		brnDefaultButtonType();
	}

	protected _pressed(): void {
		this._calendar.send({ type: 'year-cell-pressed', year: this.cell().date });
	}

	protected _keyPressed(event: KeyboardEvent): void {
		this._calendar.send(cellKeyPressed(event, this._calendar.direction(), this.cell().date));
	}

	protected _focused(): void {
		this._calendar.send({ type: 'cell-focused', cell: this.cell().date });
	}
}
