import type { BrnDecision, BrnModifierKey, BrnTextDirection } from '@spartan-ng/brain/core';
import type { BrnFormControlOutcome } from '@spartan-ng/brain/form-control-next';
import type { BrnCalendarLimits, BrnCalendarSearchStep } from './brn-calendar-availability';
import type { BrnCalendarDates } from './brn-calendar-dates';
import type { BrnCalendarMatchers } from './brn-calendar-matchers';
import type { BrnCalendarSelection } from './brn-calendar-selection';

export type BrnCalendarState<D> =
	| { readonly kind: 'pristine' }
	| { readonly kind: 'resting'; readonly focused: D; readonly month: D }
	| { readonly kind: 'active'; readonly focused: D; readonly month: D }
	| { readonly kind: 'arriving'; readonly focused: D; readonly month: D }
	| { readonly kind: 'beyond'; readonly focused: D; readonly month: D; readonly on: D }
	| { readonly kind: 'moving'; readonly focused: D; readonly month: D; readonly from: D }
	| { readonly kind: 'resting-asking'; readonly focused: D; readonly month: D; readonly asked: D }
	| { readonly kind: 'active-asking'; readonly focused: D; readonly month: D; readonly asked: D }
	| { readonly kind: 'arriving-asking'; readonly focused: D; readonly month: D; readonly asked: D }
	| {
			readonly kind: 'beyond-asking';
			readonly focused: D;
			readonly month: D;
			readonly asked: D;
			readonly on: D;
	  }
	| {
			readonly kind: 'moving-asking';
			readonly focused: D;
			readonly month: D;
			readonly asked: D;
			readonly from: D;
	  }
	| { readonly kind: 'months'; readonly focused: D; readonly month: D; readonly cursor: D }
	| { readonly kind: 'years'; readonly focused: D; readonly month: D; readonly cursor: D }
	| { readonly kind: 'months-moving'; readonly focused: D; readonly month: D; readonly cursor: D; readonly from: D }
	| { readonly kind: 'years-moving'; readonly focused: D; readonly month: D; readonly cursor: D; readonly from: D };

export type BrnCalendarDaysState<D> = Extract<
	BrnCalendarState<D>,
	{ kind: 'pristine' | 'resting' | 'active' | 'arriving' | 'beyond' | 'moving' }
>;

export type BrnCalendarPlacedDaysState<D> = Exclude<BrnCalendarDaysState<D>, { kind: 'pristine' }>;

export type BrnCalendarAskingState<D> = Extract<
	BrnCalendarState<D>,
	{ kind: 'resting-asking' | 'active-asking' | 'arriving-asking' | 'beyond-asking' | 'moving-asking' }
>;

export type BrnCalendarSettledPickingState<D> = Extract<BrnCalendarState<D>, { kind: 'months' | 'years' }>;

export type BrnCalendarMovingPickingState<D> = Extract<BrnCalendarState<D>, { kind: 'months-moving' | 'years-moving' }>;

export type BrnCalendarPickingState<D> = BrnCalendarSettledPickingState<D> | BrnCalendarMovingPickingState<D>;

export type BrnCalendarModifiers<D> = Readonly<Record<string, BrnCalendarMatchers<D>>>;

export type BrnCalendarView = 'days' | 'months' | 'years';

export type BrnCalendarHomeEndScope = 'week' | 'month';

export type BrnCalendarTabStop = 'first-day' | 'next-enabled-day';

export type BrnCalendarMonthPickFocus = 'stay' | 'day';

export type BrnCalendarPickingView = Exclude<BrnCalendarView, 'days'>;

export type BrnCalendarChangeReason = 'day-press' | 'keyboard';

export type BrnCalendarFocusSeen<D> =
	| { readonly kind: 'elsewhere' }
	| { readonly kind: 'on-day'; readonly date: D }
	| { readonly kind: 'on-outside-day'; readonly date: D; readonly month: D };

export type BrnCalendarFocusKnown<D> = BrnCalendarFocusSeen<D> | { readonly kind: 'not-attempted' };

export interface BrnCalendarMoveTold<D> {
	readonly focused: D | null;
	readonly month: D | null;
}

export type BrnCalendarEvent<D, Cause> =
	| { readonly type: 'day-focused'; readonly date: D }
	| { readonly type: 'days-blurred' }
	| { readonly type: 'day-focus-missed'; readonly date: D; readonly focus: BrnCalendarFocusSeen<D> }
	| {
			readonly type: 'change-settled';
			readonly outcome: BrnFormControlOutcome;
			readonly moved: BrnCalendarMoveTold<D>;
			readonly previous: BrnCalendarDates<D>;
	  }
	| { readonly type: 'month-input' }
	| { readonly type: 'time-zone-input'; readonly previous: BrnCalendarDates<D> }
	| {
			readonly type: 'key-pressed';
			readonly key: string;
			readonly repeat: boolean;
			readonly modifiers: readonly BrnModifierKey[];
			readonly direction: BrnTextDirection;
			readonly date: D;
			readonly cause: Cause;
	  }
	| { readonly type: 'day-pressed'; readonly date: D; readonly cause: Cause }
	| { readonly type: 'previous-month-pressed' }
	| { readonly type: 'next-month-pressed' }
	| { readonly type: 'month-picked'; readonly month: number; readonly position: number }
	| { readonly type: 'year-picked'; readonly year: number; readonly position: number }
	| { readonly type: 'view-opened'; readonly view: BrnCalendarPickingView }
	| { readonly type: 'view-closed' }
	| { readonly type: 'month-cell-pressed'; readonly month: D }
	| { readonly type: 'year-cell-pressed'; readonly year: D }
	| { readonly type: 'cell-focused'; readonly cell: D }
	| {
			readonly type: 'cell-key-pressed';
			readonly key: string;
			readonly repeat: boolean;
			readonly modifiers: readonly BrnModifierKey[];
			readonly direction: BrnTextDirection;
			readonly cell: D;
			readonly cause: Cause;
	  };

export type BrnCalendarOutsideEvent<D, Cause> = Extract<
	BrnCalendarEvent<D, Cause>,
	{ type: 'month-picked' | 'year-picked' }
>;

export type BrnCalendarCommand<D, Cause> =
	| { readonly type: 'focus-day'; readonly date: D; readonly month: D }
	| { readonly type: 'focus-cell'; readonly view: BrnCalendarPickingView; readonly date: D }
	| {
			readonly type: 'propose-change';
			readonly selection: BrnCalendarSelection<D>;
			readonly reason: BrnCalendarChangeReason;
			readonly cause: Cause;
			readonly moved: BrnCalendarMoveTold<D>;
	  }
	| { readonly type: 'report-kept'; readonly cause: Cause }
	| { readonly type: 'prevent-default'; readonly cause: Cause }
	| { readonly type: 'emit-focused-change'; readonly date: D }
	| { readonly type: 'emit-month-change'; readonly month: D }
	| { readonly type: 'emit-nav-click'; readonly step: BrnCalendarSearchStep; readonly month: D };

export interface BrnCalendarContext<D> extends BrnCalendarLimits<D> {
	readonly today: D;
	readonly defaultFocused: D | null;
	readonly month: D | null;
	readonly timeZone: string | null;
	readonly weekStartsOn: number;
	readonly homeEndScope: BrnCalendarHomeEndScope;
	readonly tabStop: BrnCalendarTabStop;
	readonly monthPickFocus: BrnCalendarMonthPickFocus;
	readonly numberOfMonths: number;
	readonly pagedNavigation: boolean;
	readonly fixedWeeks: boolean;
	readonly showOutsideDays: boolean;
	readonly modifiers: BrnCalendarModifiers<D>;
	readonly disableNavigation: boolean;
	readonly disabled: boolean;
	readonly readOnly: boolean;
	readonly preserveTime: boolean;
	readonly selection: BrnCalendarSelection<D>;
}

export interface BrnCalendarStep<D, Cause> {
	readonly state: BrnCalendarState<D>;
	readonly commands: readonly BrnCalendarCommand<D, Cause>[];
	readonly result: BrnDecision;
}

export const BRN_CALENDAR_INITIAL: BrnCalendarState<never> = { kind: 'pristine' };
