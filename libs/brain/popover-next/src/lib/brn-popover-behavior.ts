import type { OutputEmitterRef, SimpleChange } from '@angular/core';
import { type BrnCloseReaction, brnOwnEvent, brnProgram } from '@spartan-ng/brain/core';
import type { BrnInitialFocus, BrnPopoverChangeDetails } from './brn-popover-api';
import type {
	BrnAddedPopoverBehavior,
	BrnInitialEntry,
	BrnNamedPopoverBehavior,
	BrnPopoverAnnouncement,
	BrnPopoverBehavior,
	BrnPopoverBehaviorContext,
} from './brn-popover-behavior-api';
import { type BrnPopoverBehaviorSource, brnBehaviorAdded, brnBehaviorNamed } from './brn-popover-behavior-source';
import { brnPopoverOutsidePress } from './model/brn-overlay-press-policy';
import { brnCloseNumber } from './model/brn-popover-close-exit';
import { BRN_FINAL_FOCUS_TRIGGER, BRN_NO_BUBBLES } from './model/brn-popover-context';
import { type BrnPopoverDecision, type BrnRequestAnswer, brnPopoverDecision } from './model/brn-popover-decision';
import type { BrnPopoverInstant, BrnPopoverPositionerInstant } from './model/brn-popover-derived';
import type { BrnPopupPress } from './model/brn-popover-interacted';
import type { BrnNestedHover } from './model/brn-popover-leaving-model';
import type {
	BrnBehaviorPlacement,
	BrnFocusLeaveElsewhere,
	BrnFocusRecovery,
	BrnHoverExitCommand,
	BrnHoverOpenFocus,
	BrnModalScrollLock,
	BrnOwnerRemoved,
	BrnPopoverChange,
	BrnPopoverChangeReason,
	BrnPopoverStep,
	BrnProgramPinRelease,
	BrnTriggerFocused,
	BrnTriggerPress,
} from './model/brn-popover-model';
import type { BrnNamedOutsidePress, BrnOutsidePressScene } from './model/brn-popover-outside-press';
import type { BrnPopoverOwnerChange } from './model/brn-popover-owner-change';
import type { BrnPopoverBubbles, BrnPopoverFinalFocus } from './model/brn-popover-step-model';
import {
	type BrnPopoverSwipeGuardEvent,
	type BrnPopoverSwipeGuardOutsideEvent,
	type BrnPopoverSwipeGuardState,
	brnInitialSwipeGuard,
	brnSwipeGuardAllowsOutsidePress,
	nextBrnSwipeGuard,
} from './model/brn-popover-swipe-guard';

export type { BrnInitialEntry, BrnPopoverAnnouncement, BrnPopoverBehavior } from './brn-popover-behavior-api';

export type { BrnPopoverOwnerChange } from './model/brn-popover-owner-change';

export class BrnPopoverBehaviors implements BrnPopoverBehavior {
	private _source: BrnPopoverBehaviorSource = {};
	private readonly _swipeGuard = brnProgram<BrnPopoverSwipeGuardState, BrnPopoverSwipeGuardEvent, never, null>({
		initial: brnInitialSwipeGuard(),
		update: (state, event) => ({ ...nextBrnSwipeGuard(state, event), result: null }),
		run: () => undefined,
	});

	public use(source: BrnNamedPopoverBehavior): void {
		this._source = brnBehaviorNamed(this._source, source);
	}

	public add(source: BrnAddedPopoverBehavior): void {
		this._source = brnBehaviorAdded(this._source, source);
	}

	public closeOnEscape(): boolean {
		return this._source.closeOnEscape?.() ?? true;
	}

	public closeOnOutsidePress(): boolean {
		return (this._source.closeOnOutsidePress?.() ?? true) && brnSwipeGuardAllowsOutsidePress(this._swipeGuard.state());
	}

	public outsidePress(scene: BrnOutsidePressScene): BrnNamedOutsidePress {
		return (this._source.outsidePress ?? brnPopoverOutsidePress)(scene);
	}

	public guardSwipe(event: BrnPopoverSwipeGuardOutsideEvent): void {
		this._swipeGuard.send(event);
	}

	public closeWatcher(): boolean {
		return this._source.closeWatcher?.() ?? false;
	}

	public ignoresAdded(): boolean {
		return this._source.ignoresAdded?.() ?? false;
	}

	public closeOnFocusOut(): boolean {
		return this._source.closeOnFocusOut?.() ?? true;
	}

	public refusesClose(): readonly BrnPopoverChangeReason[] {
		return this._source.refusesClose?.() ?? [];
	}

	public programPinReleasedBy(): BrnProgramPinRelease {
		return this._source.programPinReleasedBy?.() ?? 'owner-leave';
	}

	public popupPress(): BrnPopupPress {
		return this._source.popupPress?.() ?? 'pins';
	}

	public modalScrollLock(): BrnModalScrollLock {
		return this._source.modalScrollLock?.() ?? 'cover-on-touch';
	}

	public opensByDefault(): boolean {
		return this._source.opensByDefault?.() ?? true;
	}

	public initialEntry(): BrnInitialEntry {
		return this._source.initialEntry?.() ?? 'still';
	}

	public inheritedInstant(): BrnPopoverInstant | null {
		return this._source.inheritedInstant?.() ?? null;
	}

	public ownerRemoved(): BrnOwnerRemoved {
		return this._source.ownerRemoved?.() ?? 'keep';
	}

	public unlistedTriggerPress(): BrnTriggerPress {
		return this._source.unlistedTriggerPress?.() ?? 'toggles';
	}

	public nestedHover(): BrnNestedHover {
		return this._source.nestedHover?.() ?? 'waited-for';
	}

	public focusLeaveElsewhere(): BrnFocusLeaveElsewhere {
		return this._source.focusLeaveElsewhere?.() ?? 'ends-hover';
	}

	public focusRecovery(): BrnFocusRecovery {
		return this._source.focusRecovery?.() ?? 'popup';
	}

	public hoverOpenFocus(): BrnHoverOpenFocus {
		return this._source.hoverOpenFocus?.() ?? 'none';
	}

	public pointerReversal(): BrnCloseReaction {
		return this._source.pointerReversal?.() ?? 'ignored';
	}

	public triggerFocus(): BrnTriggerFocused {
		return this._source.triggerFocus?.() ?? 'ignored';
	}

	public announces(): boolean {
		return this._source.announces?.() ?? false;
	}

	public announced(announcement: BrnPopoverAnnouncement): void {
		this._source.announced?.(announcement);
	}

	public mounted(): void {
		this._source.mounted?.();
	}

	public initialFocus(): BrnInitialFocus {
		return this._source.initialFocus?.() ?? true;
	}

	public finalFocus(): BrnPopoverFinalFocus {
		return this._source.finalFocus?.() ?? BRN_FINAL_FOCUS_TRIGGER;
	}

	public role(): 'dialog' | 'alertdialog' {
		return this._source.role?.() ?? 'dialog';
	}

	public bubbles(): BrnPopoverBubbles {
		return this._source.bubbles?.() ?? BRN_NO_BUBBLES;
	}

	public keepsMounted(): boolean {
		return this._source.keepsMounted?.() ?? false;
	}

	public ownsPlacement(): BrnBehaviorPlacement {
		return this._source.ownsPlacement?.() ?? 'never';
	}

	public positionerInstant(): BrnPopoverPositionerInstant {
		return this._source.positionerInstant?.() ?? { kind: 'engine' };
	}

	public ownerChanged(change: BrnPopoverOwnerChange): void {
		this._source.ownerChanged?.(change);
	}

	public hoverExit(command: BrnHoverExitCommand): void {
		this._source.hoverExit?.(command);
	}

	public dismissal(): BrnPopoverBehaviorContext {
		return {
			behaviorOwnsPlacement: this.ownsPlacement(),
			ownerRemoved: this.ownerRemoved(),
			unlistedTriggerPress: this.unlistedTriggerPress(),
			focusLeaveElsewhere: this.focusLeaveElsewhere(),
			focusRecovery: this.focusRecovery(),
			hoverOpenFocus: this.hoverOpenFocus(),
			pointerReversal: this.pointerReversal(),
			triggerFocus: this.triggerFocus(),
			announces: this.announces(),
			closeOnEscape: this.closeOnEscape(),
			closeOnOutsidePress: this.closeOnOutsidePress(),
			ignoresAdded: this.ignoresAdded(),
			closeOnFocusOut: this.closeOnFocusOut(),
			refusesClose: this.refusesClose(),
			programPinReleasedBy: this.programPinReleasedBy(),
			popupPress: this.popupPress(),
			bubbles: this.bubbles(),
		};
	}
}

export interface BrnPopoverKeeper {
	keepMounted(): boolean;
}

export function brnKeepInput(popover: BrnPopoverKeeper): { type: 'keep-mounted-input'; keep: boolean } {
	return { type: 'keep-mounted-input', keep: popover.keepMounted() };
}

export function brnCheckPopoverInputs(handle: SimpleChange | undefined): void {
	if (handle !== undefined && !handle.firstChange) {
		throw new Error(
			"BrnPopover: a popover's handle cannot change once it is set. " +
				'The handle stays bound to the popover it was first given to. ' +
				'Fix: set `handle` once, and render a new popover for another handle.',
		);
	}
}

interface BrnRequestAsking {
	readonly phase: 'asking' | 'answered';
	readonly answer: BrnRequestAnswer;
}

const BRN_ALLOWED: BrnRequestAnswer = { kind: 'allowed', exit: 'unmount', propagation: 'stopped' };

function brnHoldAnswer(answer: BrnRequestAnswer): BrnRequestAnswer {
	switch (answer.kind) {
		case 'allowed': {
			return { ...answer, exit: 'hold' };
		}
		case 'refused': {
			return answer;
		}
	}
}

function brnRequestAnswered(
	details: OutputEmitterRef<BrnPopoverChangeDetails>,
	request: BrnPopoverChange,
	cause: Event | null,
	close: number | null,
	holdLater: (close: number) => void,
): BrnRequestAnswer {
	let asking: BrnRequestAsking = { phase: 'asking', answer: BRN_ALLOWED };
	details.emit({
		open: request.open,
		reason: request.reason,
		event: cause ?? brnOwnEvent(),
		triggerId: request.trigger,
		cancel: () => {
			if (asking.phase === 'asking') {
				asking = { phase: 'asking', answer: { kind: 'refused', propagation: asking.answer.propagation } };
			}
		},
		allowPropagation: () => {
			if (asking.phase === 'asking') asking = { phase: 'asking', answer: { ...asking.answer, propagation: 'allowed' } };
		},
		preventUnmountOnClose: () => {
			if (asking.phase === 'asking') asking = { phase: 'asking', answer: brnHoldAnswer(asking.answer) };
			else if (close !== null) holdLater(close);
		},
	});
	asking = { phase: 'answered', answer: asking.answer };
	return asking.answer;
}

export function brnStepDecided(
	details: OutputEmitterRef<BrnPopoverChangeDetails>,
	step: BrnPopoverStep,
	cause: Event | null,
	holdLater: (close: number) => void,
): BrnPopoverDecision {
	const close = step.request?.open === false ? brnCloseNumber(step.state) : null;
	return brnPopoverDecision(step, (request) => brnRequestAnswered(details, request, cause, close, holdLater));
}
