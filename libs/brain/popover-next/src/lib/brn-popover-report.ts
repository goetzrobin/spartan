import type { OutputEmitterRef } from '@angular/core';
import { brnOwnEvent } from '@spartan-ng/brain/core';
import type { BrnPopoverChangeDetails } from './brn-popover-api';
import type { BrnPopoverCommand, BrnPopoverEvent, BrnPopoverState } from './model/brn-popover-model';

export type BrnReportCommand = Extract<BrnPopoverCommand, { type: 'report-after-render' }>;

interface BrnReportingPopover {
	readonly openChange: OutputEmitterRef<boolean>;
	readonly openChangeDetails: OutputEmitterRef<BrnPopoverChangeDetails>;
	readonly api: { state(): BrnPopoverState };
	send(event: BrnPopoverEvent): void;
}

export function brnReportAfterRender(popover: BrnReportingPopover, { change, close }: BrnReportCommand): void {
	queueMicrotask(() => {
		if (popover.api.state().kind === 'destroyed') return;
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
	});
}
