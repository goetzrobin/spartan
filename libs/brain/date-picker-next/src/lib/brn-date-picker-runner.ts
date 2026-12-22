import type { BrnFormControlChangeReason, BrnFormControlSettle } from '@spartan-ng/brain/form-control-next';
import type { BrnPopover } from '@spartan-ng/brain/popover-next';
import type { BrnDatePickerTextCommand, BrnDatePickerTextEvent } from './model/brn-date-picker-text-model';

export interface BrnDatePickerRunTarget<Value> {
	readonly popover: Pick<BrnPopover, 'send'>;
	propose(value: Value | null, reason: BrnFormControlChangeReason, cause: Event, settle: BrnFormControlSettle): void;
	send(event: BrnDatePickerTextEvent<Value, Event>): void;
	awaitOwner(): void;
	focusInput(): void;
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
		case 'propose-pick': {
			target.propose(command.value, 'item-press', command.cause, (taken) => {
				command.settle(taken);
				target.send({ type: 'pick-settled', taken, cause: command.cause });
			});
			return;
		}
		case 'refuse-pick': {
			command.settle(false);
			return;
		}
		case 'await-owner': {
			target.awaitOwner();
			return;
		}
		case 'open-popover': {
			target.popover.send({ type: 'owner-open', reason: command.reason }, command.cause);
			return;
		}
		case 'close-popover': {
			target.popover.send({ type: 'owner-close', reason: 'none' }, command.cause);
			return;
		}
		case 'close-after-pick': {
			target.popover.send({ type: 'item-press' }, command.cause);
			return;
		}
		case 'focus-input': {
			target.focusInput();
			return;
		}
		case 'prevent-default': {
			command.cause.preventDefault();
			return;
		}
	}
}
