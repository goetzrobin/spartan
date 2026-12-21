import type { OutputEmitterRef } from '@angular/core';
import { brnOwnEvent, brnProgram } from '@spartan-ng/brain/core';
import type { BrnPopoverChangeDetails } from './brn-popover-api';
import type { BrnPopoverEvent } from './model/brn-popover-model';
import {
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
	private readonly _program = brnProgram<BrnOwedReportsState, BrnOwedReportsEvent, BrnOwedReportsCommand, null>({
		initial: { kind: 'settled' },
		update: nextBrnOwedReports,
		run: (command) => {
			this._run(command);
		},
	});

	constructor(private readonly _popover: BrnReportingPopover) {}

	public owe(report: BrnOwedReport): void {
		this._program.send({ type: 'report-owed', report });
	}

	public settle(): boolean {
		const owed = this._program.state().kind === 'owing';
		this._program.send({ type: 'output-next' });
		return owed;
	}

	public complete(open: boolean): void {
		this.settle();
		this._popover.openChangeComplete.emit(open);
	}

	public destroy(): void {
		this._program.send({ type: 'destroyed' });
	}

	private _run(command: BrnOwedReportsCommand): void {
		switch (command.type) {
			case 'await-render-end': {
				queueMicrotask(() => {
					this._program.send({ type: 'render-ended' });
				});
				return;
			}
			case 'emit-report': {
				this._emit(command.report);
				return;
			}
		}
	}

	private _emit(report: BrnOwedReport): void {
		switch (report.type) {
			case 'complete-after-render': {
				this._popover.openChangeComplete.emit(report.open);
				return;
			}
			case 'report-after-render': {
				const { change, close } = report;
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
				this._popover.openChange.emit(change.open);
				return;
			}
		}
	}
}
