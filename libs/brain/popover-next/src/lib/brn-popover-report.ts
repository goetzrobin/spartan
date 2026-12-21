import type { OutputEmitterRef } from '@angular/core';
import { brnOwnEvent } from '@spartan-ng/brain/core';
import type { BrnPopoverChangeDetails } from './brn-popover-api';
import type { BrnPopoverCommand, BrnPopoverEvent, BrnPopoverState } from './model/brn-popover-model';

export type BrnReportCommand = Extract<BrnPopoverCommand, { type: 'complete-after-render' | 'report-after-render' }>;

interface BrnReportingPopover {
	readonly openChange: OutputEmitterRef<boolean>;
	readonly openChangeDetails: OutputEmitterRef<BrnPopoverChangeDetails>;
	readonly openChangeComplete: OutputEmitterRef<boolean>;
	readonly api: { state(): BrnPopoverState };
	send(event: BrnPopoverEvent): void;
}

function report(popover: BrnReportingPopover, command: BrnReportCommand): void {
	switch (command.type) {
		case 'complete-after-render': {
			popover.openChangeComplete.emit(command.open);
			return;
		}
		case 'report-after-render': {
			const { change, close } = command;
			popover.openChangeDetails.emit({
				open: change.open,
				reason: change.reason,
				event: brnOwnEvent(),
				triggerId: change.trigger,
				cancel: () => undefined,
				allowPropagation: () => undefined,
				preventUnmountOnClose: () => {
					popover.send({ type: 'hold', close });
				},
			});
			popover.openChange.emit(change.open);
			return;
		}
	}
}

export function brnAfterRenderReporter(popover: BrnReportingPopover): (command: BrnReportCommand) => void {
	return (command) => {
		queueMicrotask(() => {
			if (popover.api.state().kind !== 'destroyed') report(popover, command);
		});
	};
}
