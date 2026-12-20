import type { OutputEmitterRef } from '@angular/core';
import type { BrnFormControlRef } from '@spartan-ng/brain/form-control-next';
import {
	BRN_CALENDAR_CELL_MARK,
	BRN_CALENDAR_DAY_MARK,
	BRN_CALENDAR_MONTH_MARK,
	BRN_CALENDAR_ROOT_MARK,
	BRN_CALENDAR_VIEW_MARK,
} from './brn-calendar-token';
import type { BrnCalendarCommand } from './model/brn-calendar-model';
import { brnCalendarSelectionValue, type BrnCalendarValue } from './model/brn-calendar-selection';

const DAYS = `[${BRN_CALENDAR_DAY_MARK}]`;
const CELLS = `[${BRN_CALENDAR_CELL_MARK}]`;

export interface BrnCalendarFocusContext<D> {
	readonly element: HTMLElement;
	readonly daysMark: string;
	readonly key: (date: D) => string;
	readonly monthKey: (month: D) => string;
	readonly afterRender: (callback: () => void) => void;
	readonly focusMissed: (date: D, focusInDays: boolean) => void;
}

export interface BrnCalendarRunnerContext<D> extends BrnCalendarFocusContext<D> {
	readonly control: BrnFormControlRef<BrnCalendarValue<D>>;
	readonly focusedDateChange: OutputEmitterRef<D>;
	readonly monthChange: OutputEmitterRef<D>;
	readonly nextClick: OutputEmitterRef<D>;
	readonly prevClick: OutputEmitterRef<D>;
}

function activeIn(root: Node): Element | null {
	return root instanceof Document || root instanceof ShadowRoot ? root.activeElement : null;
}

function holdsDay(active: Element | null, daysMark: string): boolean {
	return (
		active !== null &&
		active.hasAttribute(BRN_CALENDAR_DAY_MARK) &&
		active.getAttribute(BRN_CALENDAR_ROOT_MARK) === daysMark
	);
}

export function brnFocusCalendarDay<D>(date: D, month: D, context: BrnCalendarFocusContext<D>): void {
	const day = context.key(date);
	const shown = context.monthKey(month);
	context.afterRender(() => {
		const target = Array.from(context.element.querySelectorAll<HTMLElement>(DAYS)).find(
			(button) =>
				button.getAttribute(BRN_CALENDAR_DAY_MARK) === day &&
				button.getAttribute(BRN_CALENDAR_MONTH_MARK) === shown &&
				button.getAttribute(BRN_CALENDAR_ROOT_MARK) === context.daysMark,
		);
		target?.focus();
		const active = activeIn(context.element.getRootNode());
		if (target === undefined || active !== target) context.focusMissed(date, holdsDay(active, context.daysMark));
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
							button.getAttribute(BRN_CALENDAR_CELL_MARK) === cell &&
							button.getAttribute(BRN_CALENDAR_VIEW_MARK) === command.view &&
							button.getAttribute(BRN_CALENDAR_ROOT_MARK) === context.daysMark,
					)
					?.focus();
			});
			return;
		}
		case 'propose-change': {
			context.control.propose(
				brnCalendarSelectionValue(command.selection),
				command.reason === 'keyboard' ? 'keyboard' : 'none',
				command.cause,
			);
			return;
		}
		case 'prevent-default': {
			command.cause.preventDefault();
			return;
		}
		case 'emit-focused-change': {
			context.focusedDateChange.emit(command.date);
			return;
		}
		case 'emit-month-change': {
			context.monthChange.emit(command.month);
			return;
		}
		case 'emit-nav-click': {
			(command.step < 0 ? context.prevClick : context.nextClick).emit(command.month);
			return;
		}
	}
}
