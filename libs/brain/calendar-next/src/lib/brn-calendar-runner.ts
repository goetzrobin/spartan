import type { OutputEmitterRef } from '@angular/core';
import type { BrnFormControlRef } from '@spartan-ng/brain/form-control-next';
import { BRN_CALENDAR_DAY_MARK } from './brn-calendar-token';
import type { BrnCalendarCommand } from './model/brn-calendar-model';
import type { BrnCalendarValue } from './model/brn-calendar-selection';

export interface BrnCalendarRunnerContext<D> {
	readonly element: HTMLElement;
	readonly control: BrnFormControlRef<BrnCalendarValue<D>>;
	readonly focusedDateChange: OutputEmitterRef<D>;
	readonly monthChange: OutputEmitterRef<D>;
	readonly key: (date: D) => string;
	readonly afterRender: (callback: () => void) => void;
}

function focusDay(element: HTMLElement, key: string): void {
	const days = Array.from(element.querySelectorAll<HTMLElement>(`[${BRN_CALENDAR_DAY_MARK}="${key}"]`));
	(days.find((day) => !day.hasAttribute('data-outside')) ?? days[0])?.focus();
}

export function brnRunCalendarCommand<D>(
	command: BrnCalendarCommand<D, Event>,
	context: BrnCalendarRunnerContext<D>,
): void {
	switch (command.type) {
		case 'focus-day': {
			const key = context.key(command.date);
			context.afterRender(() => {
				focusDay(context.element, key);
			});
			return;
		}
		case 'propose-change': {
			context.control.propose(
				command.selection.value,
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
