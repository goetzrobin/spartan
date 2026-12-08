import type { OutputEmitterRef, SimpleChange } from '@angular/core';
import type { BrnInitialFocus, BrnPopoverChangeDetails } from './brn-popover-api';
import type { BrnAnchor } from './brn-popover-virtual-anchor';
import { brnCloseNumber } from './model/brn-popover-close-exit';
import { type BrnPopoverDecision, type BrnRequestAnswer, brnPopoverDecision } from './model/brn-popover-decision';
import type {
	BrnFocusLeaveElsewhere,
	BrnOwnerRemoved,
	BrnPopoverChange,
	BrnPopoverCommand,
	BrnPopoverContext,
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
	anchor(): BrnAnchor | null;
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

	public anchor(): BrnAnchor | null {
		return this._source.anchor?.() ?? null;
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

type BrnRequestAsking =
	{ readonly phase: 'asking'; readonly answer: BrnRequestAnswer } | { readonly phase: 'answered' };

const BRN_ALLOWED: BrnRequestAnswer = { kind: 'allowed', exit: 'unmount' };

function brnHoldAnswer(answer: BrnRequestAnswer): BrnRequestAnswer {
	switch (answer.kind) {
		case 'allowed': {
			return { kind: 'allowed', exit: 'hold' };
		}
		case 'refused': {
			return answer;
		}
	}
}

function brnAnswerOf(asking: BrnRequestAsking): BrnRequestAnswer {
	switch (asking.phase) {
		case 'asking': {
			return asking.answer;
		}
		case 'answered': {
			return BRN_ALLOWED;
		}
	}
}

function brnRequestAnswered(
	details: OutputEmitterRef<BrnPopoverChangeDetails>,
	request: BrnPopoverChange,
	close: number | null,
	holdLater: (close: number) => void,
): BrnRequestAnswer {
	let asking: BrnRequestAsking = { phase: 'asking', answer: BRN_ALLOWED };
	details.emit({
		...request,
		cancel: () => {
			if (asking.phase === 'asking') asking = { phase: 'asking', answer: { kind: 'refused' } };
		},
		preventUnmountOnClose: () => {
			if (asking.phase === 'asking') asking = { phase: 'asking', answer: brnHoldAnswer(asking.answer) };
			else if (close !== null) holdLater(close);
		},
	});
	const answer = brnAnswerOf(asking);
	asking = { phase: 'answered' };
	return answer;
}

export function brnStepDecided(
	details: OutputEmitterRef<BrnPopoverChangeDetails>,
	step: BrnPopoverStep,
	holdLater: (close: number) => void,
): BrnPopoverDecision {
	const close = step.request?.open === false ? brnCloseNumber(step.state) : null;
	return brnPopoverDecision(step, (request) => brnRequestAnswered(details, request, close, holdLater));
}
