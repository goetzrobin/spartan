import { computed, Directive, inject, input } from '@angular/core';
import type { BrnModifierKey } from '@spartan-ng/brain/core';
import { BRN_CALENDAR, BRN_CALENDAR_GRID, type BrnCalendarGridRef, type BrnCalendarRef } from './brn-calendar-token';

export function brnCalendarModifiersOf(event: KeyboardEvent): readonly BrnModifierKey[] {
	const held: BrnModifierKey[] = [];
	if (event.shiftKey) held.push('Shift');
	if (event.ctrlKey) held.push('Control');
	if (event.altKey) held.push('Alt');
	if (event.metaKey) held.push('Meta');
	return held;
}

@Directive({
	selector: 'button[brnCalendarDay]',
	exportAs: 'brnCalendarDay',
	host: {
		type: 'button',
		'[attr.data-brn-calendar-day]': '_key()',
		'[attr.data-brn-calendar-month]': '_monthKey()',
		'[attr.data-brn-calendar-root]': '_calendar.daysMark',
		'[attr.tabindex]': 'marks().tabStop ? 0 : -1',
		'[disabled]': 'marks().closed',
		'[attr.data-selected]': 'marks().selected ? "" : null',
		'[attr.data-selected-single]': 'marks().selectedSingle ? "true" : null',
		'[attr.data-focused]': 'marks().focused ? "" : null',
		'[attr.data-disabled]': 'marks().disabled ? "" : null',
		'[attr.data-outside]': 'marks().outside ? "" : null',
		'[attr.data-today]': 'marks().today ? "" : null',
		'[attr.data-hidden]': 'marks().hidden ? "" : null',
		'[attr.data-modifiers]': 'marks().modifiers.length > 0 ? marks().modifiers.join(" ") : null',
		'[attr.data-range-start]': 'marks().rangeStart ? "" : null',
		'[attr.data-range-end]': 'marks().rangeEnd ? "" : null',
		'[attr.data-range-middle]': 'marks().rangeMiddle ? "" : null',
		'(click)': '_pressed($event)',
		'(keydown)': '_keyPressed($event)',
		'(focus)': '_focused()',
		'(blur)': '_blurred($event)',
	},
})
export class BrnCalendarDay<D> {
	protected readonly _calendar = inject(BRN_CALENDAR) as BrnCalendarRef<D>;
	private readonly _grid = inject(BRN_CALENDAR_GRID) as BrnCalendarGridRef<D>;

	public readonly date = input.required<D>({ alias: 'brnCalendarDay' });

	public readonly marks = computed(() => this._calendar.marks(this._grid.month(), this.date()));
	protected readonly _key = computed(() => this._calendar.key(this.date()));
	protected readonly _monthKey = computed(() => this._calendar.monthKey(this._grid.month()));

	protected _pressed(event: MouseEvent): void {
		this._calendar.send({ type: 'day-pressed', date: this.date(), cause: event });
	}

	protected _keyPressed(event: KeyboardEvent): void {
		if (event.repeat && (event.key === 'Enter' || event.key === ' ')) {
			event.preventDefault();
			return;
		}
		this._calendar.send({
			type: 'key-pressed',
			key: event.key,
			modifiers: brnCalendarModifiersOf(event),
			direction: this._calendar.direction(),
			date: this.date(),
			cause: event,
		});
	}

	protected _focused(): void {
		this._calendar.send({ type: 'day-focused', date: this.date() });
	}

	protected _blurred(event: FocusEvent): void {
		if (!this._calendar.holdsDay(event.relatedTarget)) this._calendar.send({ type: 'days-blurred' });
	}
}
