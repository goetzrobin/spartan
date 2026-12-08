import type { OutputEmitterRef, SimpleChange } from '@angular/core';
import type { BrnInitialFocus, BrnPopoverChangeDetails } from './brn-popover-api';
import type { BrnPopoverOwnerChange, BrnPopoverViewportRef } from './brn-popover-registry';
import { type BrnPopoverDecision, brnPopoverDecision } from './model/brn-popover-decision';
import { brnPopoverShownTrigger } from './model/brn-popover-derived';
import type {
	BrnFocusLeaveElsewhere,
	BrnOwnerRemoved,
	BrnPopoverChange,
	BrnPopoverCommand,
	BrnPopoverContext,
	BrnPopoverState,
	BrnPopoverStep,
	BrnProgramPinRelease,
	BrnTriggerPress,
} from './model/brn-popover-model';

export type BrnPopoverAnnouncement = Extract<
	BrnPopoverCommand,
	{ type: 'announce-opened' | 'announce-closed' | 'announce-hidden' }
>;

export interface BrnPopoverBehavior {
	closeOnEscape(): boolean;
	closeOnOutsidePress(): boolean;
	closeOnFocusOut(): boolean;
	programPinReleasedBy(): BrnProgramPinRelease;
	opensByDefault(): boolean;
	ownerRemoved(): BrnOwnerRemoved;
	unlistedTriggerPress(): BrnTriggerPress;
	focusLeaveElsewhere(): BrnFocusLeaveElsewhere;
	announces(): boolean;
	announced(announcement: BrnPopoverAnnouncement): void;
	initialFocus(): BrnInitialFocus;
	role(): 'dialog' | 'alertdialog';
	ownerChanged(change: BrnPopoverOwnerChange): void;
}

export type { BrnPopoverOwnerChange } from './brn-popover-registry';

export class BrnPopoverBehaviors implements BrnPopoverBehavior {
	private _source: Partial<BrnPopoverBehavior> = {};

	public use(source: Partial<BrnPopoverBehavior>): void {
		this._source = { ...this._source, ...source };
	}

	public closeOnEscape(): boolean {
		return this._source.closeOnEscape?.() ?? true;
	}

	public closeOnOutsidePress(): boolean {
		return this._source.closeOnOutsidePress?.() ?? true;
	}

	public closeOnFocusOut(): boolean {
		return this._source.closeOnFocusOut?.() ?? true;
	}

	public programPinReleasedBy(): BrnProgramPinRelease {
		return this._source.programPinReleasedBy?.() ?? 'owner-leave';
	}

	public opensByDefault(): boolean {
		return this._source.opensByDefault?.() ?? true;
	}

	public ownerRemoved(): BrnOwnerRemoved {
		return this._source.ownerRemoved?.() ?? 'keep';
	}

	public unlistedTriggerPress(): BrnTriggerPress {
		return this._source.unlistedTriggerPress?.() ?? 'toggles';
	}

	public focusLeaveElsewhere(): BrnFocusLeaveElsewhere {
		return this._source.focusLeaveElsewhere?.() ?? 'ends-hover';
	}

	public announces(): boolean {
		return this._source.announces?.() ?? false;
	}

	public announced(announcement: BrnPopoverAnnouncement): void {
		this._source.announced?.(announcement);
	}

	public initialFocus(): BrnInitialFocus {
		return this._source.initialFocus?.() ?? true;
	}

	public role(): 'dialog' | 'alertdialog' {
		return this._source.role?.() ?? 'dialog';
	}

	public ownerChanged(change: BrnPopoverOwnerChange): void {
		this._source.ownerChanged?.(change);
	}

	public dismissal(): Pick<
		BrnPopoverContext,
		| 'closeOnEscape'
		| 'closeOnOutsidePress'
		| 'closeOnFocusOut'
		| 'programPinReleasedBy'
		| 'ownerRemoved'
		| 'unlistedTriggerPress'
		| 'focusLeaveElsewhere'
		| 'announces'
	> {
		return {
			ownerRemoved: this.ownerRemoved(),
			unlistedTriggerPress: this.unlistedTriggerPress(),
			focusLeaveElsewhere: this.focusLeaveElsewhere(),
			announces: this.announces(),
			closeOnEscape: this.closeOnEscape(),
			closeOnOutsidePress: this.closeOnOutsidePress(),
			closeOnFocusOut: this.closeOnFocusOut(),
			programPinReleasedBy: this.programPinReleasedBy(),
		};
	}
}

export function brnCheckPopoverInputs(
	handle: SimpleChange | undefined,
	open: boolean | undefined,
	defaultOpen: boolean,
): void {
	if (handle !== undefined && !handle.firstChange) {
		throw new Error("BrnPopover: a popover's handle cannot change once it is set.");
	}
	if (open !== undefined && defaultOpen) {
		throw new Error('BrnPopover: use either [open] (controlled) or defaultOpen (uncontrolled), not both.');
	}
}

function brnRequestAllowed(details: OutputEmitterRef<BrnPopoverChangeDetails>, request: BrnPopoverChange): boolean {
	let cancelled = false;
	details.emit({
		...request,
		cancel: () => {
			cancelled = true;
		},
	});
	return !cancelled;
}

export function brnStepDecided(
	details: OutputEmitterRef<BrnPopoverChangeDetails>,
	step: BrnPopoverStep,
): BrnPopoverDecision {
	return brnPopoverDecision(step, (request) => brnRequestAllowed(details, request));
}

export function brnTellOwnerChange(
	before: BrnPopoverState,
	after: BrnPopoverState,
	listeners: readonly (BrnPopoverViewportRef | null)[],
): void {
	const from = brnPopoverShownTrigger(before);
	const to = brnPopoverShownTrigger(after);
	if (from === to) return;
	for (const listener of listeners) listener?.ownerChanged({ from, to });
}
