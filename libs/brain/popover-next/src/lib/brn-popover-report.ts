import type { OutputEmitterRef } from '@angular/core';
import { brnOwnEvent, brnProgram } from '@spartan-ng/brain/core';
import type { BrnPopoverChangeDetails } from './brn-popover-api';
import type { BrnPopoverEvent } from './model/brn-popover-model';
import {
	type BrnOwedOutput,
	type BrnOwedReport,
	type BrnOwedReportsCommand,
	type BrnOwedReportsEvent,
	type BrnOwedReportsState,
	nextBrnOwedReports,
} from './model/brn-popover-owed-reports';

interface BrnReportingPopover {
	readonly openChange: OutputEmitterRef<boolean>;
	readonly openChangeDetails: OutputEmitterRef<BrnPopoverChangeDetails>;
	readonly openChangeComplete: OutputEmitterRef<boolean>;
	send(event: BrnPopoverEvent): void;
}

export class BrnPopoverReports {
	private readonly _program = brnProgram<
		BrnOwedReportsState,
		BrnOwedReportsEvent,
		BrnOwedReportsCommand,
		BrnOwedOutput | null
	>({
		initial: { kind: 'settled' },
		update: nextBrnOwedReports,
		run: () => {
			queueMicrotask(() => {
				this.settle();
			});
		},
	});

	constructor(private readonly _popover: BrnReportingPopover) {}

	public owe(report: BrnOwedReport): void {
		this._program.send({ type: 'report-owed', report });
	}

	public withdraw(): void {
		this._program.send({ type: 'change-withdrawn' });
	}

	public settle(): boolean {
		const output = this._next();
		if (output === null) return false;
		this._emit(output);
		this.settle();
		return true;
	}

	public complete(open: boolean): void {
		this.settle();
		this._popover.openChangeComplete.emit(open);
	}

	public destroy(): void {
		this._program.send({ type: 'destroyed' });
	}

	private _next(): BrnOwedOutput | null {
		const outcome = this._program.send({ type: 'next-output-taken' });
		return outcome.kind === 'stepped' ? outcome.result : null;
	}

	private _emit(output: BrnOwedOutput): void {
		switch (output.type) {
			case 'complete': {
				this._popover.openChangeComplete.emit(output.open);
				return;
			}
			case 'change': {
				this._popover.openChange.emit(output.open);
				return;
			}
			case 'change-details': {
				const { change, close } = output;
				this._popover.openChangeDetails.emit({
					open: change.open,
					reason: change.reason,
					event: brnOwnEvent(),
					triggerId: change.trigger,
					cancel: () => undefined,
					allowPropagation: () => undefined,
					preventUnmountOnClose: () => {
						this._popover.send({ type: 'hold', close });
					},
				});
				return;
			}
		}
	}
}
