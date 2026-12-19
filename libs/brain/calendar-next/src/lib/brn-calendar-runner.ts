import type { OutputEmitterRef } from '@angular/core';
import type { BrnFormControlRef } from '@spartan-ng/brain/form-control-next';
import { BRN_CALENDAR_DAY_MARK, BRN_CALENDAR_MONTH_MARK, BRN_CALENDAR_ROOT_MARK } from './brn-calendar-token';
import type { BrnCalendarCommand } from './model/brn-calendar-model';
import { brnCalendarSelectionValue, type BrnCalendarValue } from './model/brn-calendar-selection';

export interface BrnCalendarRunnerContext<D> {
	readonly element: HTMLElement;
	readonly rootId: () => string;
	readonly control: BrnFormControlRef<BrnCalendarValue<D>>;
	readonly focusedDateChange: OutputEmitterRef<D>;
	readonly monthChange: OutputEmitterRef<D>;
	readonly key: (date: D) => string;
	readonly monthKey: (month: D) => string;
	readonly afterRender: (callback: () => void) => void;
}

export function brnRunCalendarCommand<D>(
	command: BrnCalendarCommand<D, Event>,
	context: BrnCalendarRunnerContext<D>,
): void {
	switch (command.type) {
		case 'focus-day': {
			const day = `[${BRN_CALENDAR_DAY_MARK}="${context.key(command.date)}"]`;
			const month = `[${BRN_CALENDAR_MONTH_MARK}="${context.monthKey(command.month)}"]`;
			context.afterRender(() => {
				const root = `[${BRN_CALENDAR_ROOT_MARK}="${context.rootId()}"]`;
				context.element.querySelector<HTMLElement>(`${day}${month}${root}`)?.focus();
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
	}
}
