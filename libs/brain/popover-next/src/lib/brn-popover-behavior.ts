import type { OutputEmitterRef, SimpleChange } from '@angular/core';
import type { BrnInitialFocus, BrnPopoverChangeDetails } from './brn-popover-api';
import type {
	BrnFocusLeaveElsewhere,
	BrnOwnerRemoved,
	BrnPopoverChange,
	BrnPopoverCommand,
	BrnPopoverContext,
	BrnPopoverRefusal,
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
}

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

export type BrnPopoverDecision =
	| { readonly kind: 'no-request'; readonly state: BrnPopoverState; readonly commands: readonly BrnPopoverCommand[] }
	| {
			readonly kind: 'granted';
			readonly change: BrnPopoverChange;
			readonly state: BrnPopoverState;
			readonly commands: readonly BrnPopoverCommand[];
	  }
	| { readonly kind: 'refused'; readonly requested: BrnPopoverChange; readonly refusal: BrnPopoverRefusal };

export function brnStepDecided(
	details: OutputEmitterRef<BrnPopoverChangeDetails>,
	step: BrnPopoverStep,
): BrnPopoverDecision {
	if (step.request === null) return { kind: 'no-request', state: step.state, commands: step.commands };
	if (brnRequestAllowed(details, step.request)) {
		return { kind: 'granted', change: step.request, state: step.state, commands: step.commands };
	}
	return { kind: 'refused', requested: step.request, refusal: step.refused };
}

export function brnDecisionTaken(decision: BrnPopoverDecision): BrnPopoverRefusal {
	switch (decision.kind) {
		case 'no-request':
		case 'granted': {
			return { kind: 'step', state: decision.state, commands: decision.commands };
		}
		case 'refused': {
			return decision.refusal;
		}
	}
}
