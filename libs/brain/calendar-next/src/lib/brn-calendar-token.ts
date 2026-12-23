import { InjectionToken, type Signal } from '@angular/core';
import type { BrnDecision, BrnProgramOutcome, BrnTextDirection } from '@spartan-ng/brain/core';
import type { BrnCalendarLimitSource } from './brn-calendar-context';
import type { BrnCalendarDateDisabled, BrnCalendarDateHidden } from './brn-calendar-control';
import type {
	BrnCalendarContext,
	BrnCalendarEvent,
	BrnCalendarState,
	BrnCalendarView,
} from './model/brn-calendar-model';
import { type BrnCalendarPlace } from './model/brn-calendar-place';
import type { BrnCalendarMode } from './model/brn-calendar-selection';
import { brnRequireCalendarDate } from './model/brn-calendar-valid';
import type { BrnCalendarViewCell, BrnCalendarYearPage } from './model/brn-calendar-view-cells';
import type { BrnCalendarDayMarks } from './model/brn-calendar-views';

export interface BrnCalendarRef<D> {
	readonly state: Signal<BrnCalendarState<D>>;
	readonly context: Signal<BrnCalendarContext<D>>;
	readonly place: Signal<BrnCalendarPlace<D>>;
	readonly limits: Signal<BrnCalendarLimitSource<D>>;
	readonly settings: { readonly mode: Signal<BrnCalendarMode> };
	readonly months: Signal<readonly D[]>;
	readonly rootId: Signal<string>;
	readonly daysMark: string;
	readonly disabled: Signal<boolean>;
	readonly submission: Signal<readonly string[]>;
	readonly previousDisabled: Signal<boolean>;
	readonly nextDisabled: Signal<boolean>;
	readonly navigationDisabled: Signal<boolean>;
	readonly view: Signal<BrnCalendarView>;
	readonly viewCells: Signal<readonly BrnCalendarViewCell<D>[]>;
	readonly viewYears: Signal<BrnCalendarYearPage>;
	send(event: BrnCalendarEvent<D, Event>): BrnProgramOutcome<BrnDecision>;
	key(date: D): string;
	monthKey(month: D): string;
	direction(): BrnTextDirection;
	labelId(month: D): string;
	marks(month: D, date: D): BrnCalendarDayMarks;
	weekNumber(date: D): number | null;
	holdsDay(target: EventTarget | null): boolean;
}

export interface BrnCalendarGridRef<D> {
	readonly month: Signal<D>;
}

export interface BrnCalendarOwner<D> {
	mode(): BrnCalendarMode;
	timeZone(): string | undefined;
	watchTimeZone(changed: (previous: string | undefined) => void): () => void;
	minSelected(): number | undefined;
	maxSelected(): number | undefined;
	excludeDisabled(): boolean;
	min(): D | undefined;
	max(): D | undefined;
	startMonth(): D | undefined;
	endMonth(): D | undefined;
	dateDisabled(): BrnCalendarDateDisabled<D> | undefined;
	dateHidden(): BrnCalendarDateHidden<D> | undefined;
	disabled(): boolean;
	readOnly(): boolean;
	required(): boolean;
	selectionKept(cause: Event): void;
	takesFocus(): boolean;
}

export function brnCalendarPartMonth<D>(calendar: BrnCalendarRef<D>, month: D | undefined): D {
	return brnRequireCalendarDate(calendar.context().dates, 'month', month) ?? calendar.place().month;
}

export const BRN_CALENDAR_OWNER = new InjectionToken<BrnCalendarOwner<unknown>>('BrnCalendarOwner');
export const BRN_CALENDAR = new InjectionToken<BrnCalendarRef<unknown>>('BrnCalendar');
export const BRN_CALENDAR_GRID = new InjectionToken<BrnCalendarGridRef<unknown>>('BrnCalendarGrid');

export const BRN_CALENDAR_DAY_MARK = 'data-brn-calendar-day';
export const BRN_CALENDAR_MONTH_MARK = 'data-brn-calendar-month';
export const BRN_CALENDAR_ROOT_MARK = 'data-brn-calendar-root';
export const BRN_CALENDAR_CELL_MARK = 'data-brn-calendar-cell';
export const BRN_CALENDAR_VIEW_MARK = 'data-brn-calendar-view';

function isElement(target: EventTarget | null): target is Element {
	return target !== null && 'nodeType' in target && target.nodeType === 1;
}

export function brnCalendarHeldDay(target: EventTarget | null, daysMark: string): Element | null {
	return isElement(target) &&
		target.hasAttribute(BRN_CALENDAR_DAY_MARK) &&
		target.getAttribute(BRN_CALENDAR_ROOT_MARK) === daysMark
		? target
		: null;
}

export function brnCalendarHoldsDay(target: EventTarget | null, daysMark: string): boolean {
	return brnCalendarHeldDay(target, daysMark) !== null;
}
