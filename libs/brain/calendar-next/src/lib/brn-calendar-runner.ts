import { type OutputEmitterRef, type Signal, untracked } from '@angular/core';
import type { BrnFormControlOutcome, BrnFormControlRef } from '@spartan-ng/brain/form-control-next';
import {
	BRN_CALENDAR_CELL_MARK,
	BRN_CALENDAR_DAY_MARK,
	BRN_CALENDAR_MONTH_MARK,
	BRN_CALENDAR_ROOT_MARK,
	BRN_CALENDAR_VIEW_MARK,
	brnCalendarHeldDay,
} from './brn-calendar-token';
import type { BrnCalendarDates } from './model/brn-calendar-dates';
import type { BrnCalendarCommand, BrnCalendarFocusSeen, BrnCalendarMoveTold } from './model/brn-calendar-model';
import { brnCalendarSelectionValue, type BrnCalendarValue } from './model/brn-calendar-selection';

const DAYS = `[${BRN_CALENDAR_DAY_MARK}]`;
const CELLS = `[${BRN_CALENDAR_CELL_MARK}]`;

export interface BrnCalendarFocusContext<D> {
	readonly element: HTMLElement;
	readonly daysMark: string;
	readonly key: (date: D) => string;
	readonly monthKey: (month: D) => string;
	readonly afterRender: (callback: () => void) => void;
	readonly takesFocus: () => boolean;
	readonly shownDay: (key: string) => D | null;
	readonly focusMissed: (date: D, focus: BrnCalendarFocusSeen<D>) => void;
}

export interface BrnCalendarTelling<D> {
	readonly dates: Signal<BrnCalendarDates<D>>;
	readonly focusedDateChange: OutputEmitterRef<D>;
	readonly monthChange: OutputEmitterRef<D>;
	readonly nextClick: OutputEmitterRef<D>;
	readonly prevClick: OutputEmitterRef<D>;
}

export interface BrnCalendarRunnerContext<D> extends BrnCalendarFocusContext<D> {
	readonly control: BrnFormControlRef<BrnCalendarValue<D>>;
	readonly selectionKept: (cause: Event) => void;
	readonly changeSettled: (
		outcome: BrnFormControlOutcome,
		moved: BrnCalendarMoveTold<D>,
		previous: BrnCalendarDates<D>,
	) => void;
	readonly calendar: BrnCalendarTelling<D>;
}

function holdsFocus(root: Node): root is Document | ShadowRoot {
	return 'activeElement' in root && (root.nodeType === 9 || root.nodeType === 11);
}

function seen<D>(active: Element | null, context: BrnCalendarFocusContext<D>): BrnCalendarFocusSeen<D> {
	const held = brnCalendarHeldDay(active, context.daysMark);
	const date = held === null ? null : context.shownDay(held.getAttribute(BRN_CALENDAR_DAY_MARK) ?? '');
	if (held === null || date === null) return { kind: 'elsewhere' };
	const shownIn = held.getAttribute(BRN_CALENDAR_MONTH_MARK) ?? '';
	if (shownIn === context.monthKey(date)) return { kind: 'on-day', date };
	const month = context.shownDay(shownIn);
	return month === null ? { kind: 'elsewhere' } : { kind: 'on-outside-day', date, month };
}

export function brnFocusCalendarDay<D>(date: D, month: D, context: BrnCalendarFocusContext<D>): void {
	const day = context.key(date);
	const shown = context.monthKey(month);
	context.afterRender(() => {
		const target = context.takesFocus()
			? Array.from(context.element.querySelectorAll<HTMLElement>(DAYS)).find(
					(button) =>
						button.getAttribute(BRN_CALENDAR_DAY_MARK) === day &&
						button.getAttribute(BRN_CALENDAR_MONTH_MARK) === shown &&
						button.getAttribute(BRN_CALENDAR_ROOT_MARK) === context.daysMark,
				)
			: undefined;
		target?.focus();
		const root = context.element.getRootNode();
		const active = holdsFocus(root) ? root.activeElement : null;
		if (target === undefined || active !== target) context.focusMissed(date, seen(active, context));
	});
}

export function brnRunCalendarCommand<D>(
	command: BrnCalendarCommand<D, Event>,
	context: BrnCalendarRunnerContext<D>,
): void {
	switch (command.type) {
		case 'focus-day': {
			brnFocusCalendarDay(command.date, command.month, context);
			return;
		}
		case 'focus-cell': {
			const cell = context.key(command.date);
			context.afterRender(() => {
				Array.from(context.element.querySelectorAll<HTMLElement>(CELLS))
					.find(
						(button) =>
							!button.matches(':disabled') &&
							button.getAttribute(BRN_CALENDAR_CELL_MARK) === cell &&
							button.getAttribute(BRN_CALENDAR_VIEW_MARK) === command.view &&
							button.getAttribute(BRN_CALENDAR_ROOT_MARK) === context.daysMark,
					)
					?.focus();
			});
			return;
		}
		case 'propose-change': {
			const previous = untracked(context.calendar.dates);
			context.control.propose(
				brnCalendarSelectionValue(command.selection),
				command.reason === 'keyboard' ? 'keyboard' : 'none',
				command.cause,
				(outcome) => {
					context.changeSettled(outcome, command.moved, previous);
				},
			);
			return;
		}
		case 'report-kept': {
			context.selectionKept(command.cause);
			return;
		}
		case 'prevent-default': {
			command.cause.preventDefault();
			return;
		}
		case 'emit-focused-change': {
			context.calendar.focusedDateChange.emit(command.date);
			return;
		}
		case 'emit-month-change': {
			context.calendar.monthChange.emit(command.month);
			return;
		}
		case 'emit-nav-click': {
			(command.step < 0 ? context.calendar.prevClick : context.calendar.nextClick).emit(command.month);
			return;
		}
	}
}
