import type { BrnFormControlChangeReason, BrnFormControlSettle } from '@spartan-ng/brain/form-control-next';
import type { BrnDatePickerTextCommand, BrnDatePickerTextEvent } from './model/brn-date-picker-text-model';

export interface BrnDatePickerRunTarget<Value> {
	propose(value: Value | null, reason: BrnFormControlChangeReason, cause: Event, settle: BrnFormControlSettle): void;
	send(event: BrnDatePickerTextEvent<Event>): void;
	awaitOwner(): void;
	focusControl(): void;
}

export function brnRunDatePickerCommand<Value>(
	command: BrnDatePickerTextCommand<Value, Event>,
	target: BrnDatePickerRunTarget<Value>,
): void {
	switch (command.type) {
		case 'propose-value': {
			target.propose(command.value, command.reason, command.cause, (taken) => {
				target.send({ type: 'proposal-settled', taken });
			});
			return;
		}
		case 'await-owner': {
			target.awaitOwner();
			return;
		}
		case 'focus-control': {
			target.focusControl();
			return;
		}
		case 'prevent-default': {
			command.cause.preventDefault();
			return;
		}
	}
}
