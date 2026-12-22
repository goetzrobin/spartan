import type { BrnCloseFocus } from './brn-popover-focus-model';
import type { BrnCloseCause, BrnCloseEnd, BrnHoverVia, BrnPressInput, BrnTriggerId } from './brn-popover-model';
import type { BrnCloseExit } from './brn-popover-option-model';
import type { BrnPopoverOwner } from './brn-popover-owner-model';
import type { BrnPopoverChangeReason } from './brn-popover-reason-model';

export type BrnCloseBy =
	{ kind: 'request'; press: BrnPressInput | null } | { kind: 'prop'; keeps: BrnPopoverOwner | null };

export type BrnCloseByNoOwner = Exclude<BrnCloseBy, { kind: 'prop' }> | { kind: 'prop'; keeps: null };

export interface BrnLastClose {
	reason: BrnPopoverChangeReason;
	by: BrnCloseBy;
}

export interface BrnPastClose extends BrnLastClose {
	by: BrnCloseByNoOwner;
}

export interface BrnPendingOpen {
	trigger: BrnTriggerId;
	via: BrnHoverVia;
	warm: boolean;
}

export type BrnRequestedExit = BrnCloseExit | 'at-once';

export interface BrnCloseRequest {
	reason: BrnPopoverChangeReason;
	focus: BrnCloseFocus;
	cause: BrnCloseCause;
	by: BrnCloseBy;
	exit: BrnRequestedExit;
	allowed: readonly number[];
}

export interface BrnDecidedClose extends BrnCloseRequest {
	exit: BrnCloseExit;
	end: BrnCloseEnd;
}
