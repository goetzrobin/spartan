import type { BrnCloseFocus } from './brn-popover-focus-model';
import type { BrnCloseBy, BrnCloseCause, BrnCloseEnd, BrnHoverVia, BrnTriggerId } from './brn-popover-model';
import type { BrnCloseExit } from './brn-popover-option-model';
import type { BrnPopoverChangeReason } from './brn-popover-reason-model';

export interface BrnLastClose {
	reason: BrnPopoverChangeReason;
	by: BrnCloseBy;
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
