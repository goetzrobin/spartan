import type {
	BrnFocusLeaveElsewhere,
	BrnOwnerRemoved,
	BrnPopoverCommand,
	BrnPopoverReason,
	BrnPopoverState,
	BrnProgramPinRelease,
	BrnScrollBehavior,
	BrnTriggerId,
	BrnTriggerPress,
} from './brn-popover-model';

export interface BrnPopoverChange {
	open: boolean;
	reason: BrnPopoverReason;
	trigger: BrnTriggerId | null;
}

export type BrnFinalFocusWhen = 'always' | 'lost';

export interface BrnPopoverContext {
	controlled: boolean;
	triggerId: BrnTriggerId | null;
	triggerRenamed: 'follow' | 'close';
	modal: boolean | 'trap-focus';
	closePart: boolean;
	keepMounted: boolean;
	scrollBehavior: BrnScrollBehavior;
	disabledTriggers: ReadonlySet<BrnTriggerId>;
	triggerPress: ReadonlyMap<BrnTriggerId, BrnTriggerPress>;
	unlistedTriggerPress: BrnTriggerPress;
	focusLeaveElsewhere: BrnFocusLeaveElsewhere;
	ownerRemoved: BrnOwnerRemoved;
	announces: boolean;
	finalFocus: 'trigger' | 'custom' | 'none';
	finalFocusBlockedBy: readonly BrnPopoverReason[];
	finalFocusWhen: BrnFinalFocusWhen;
	closeOnEscape: boolean;
	closeOnOutsidePress: boolean;
	closeOnFocusOut: boolean;
	programPinReleasedBy: BrnProgramPinRelease;
}

export type BrnPopoverStep =
	| { state: BrnPopoverState; commands: readonly BrnPopoverCommand[]; request: null }
	| {
			state: BrnPopoverState;
			commands: readonly BrnPopoverCommand[];
			request: BrnPopoverChange;
			refused: BrnPopoverRefusal;
	  };

export type BrnPopoverRefusal =
	{ kind: 'unchanged' } | { kind: 'step'; state: BrnPopoverState; commands: readonly BrnPopoverCommand[] };

export function isBrnTriggerId(value: string): value is BrnTriggerId {
	return value.length > 0 && !/\s/.test(value);
}

export function toBrnTriggerId(value: string): BrnTriggerId {
	if (!isBrnTriggerId(value)) {
		throw new Error(`BrnPopover: trigger id "${value}" must be non-empty and contain no whitespace.`);
	}
	return value;
}
