declare const brand: unique symbol;
type Brand<T, Name extends string> = T & { readonly [brand]: Name };

export type BrnTriggerId = Brand<string, 'BrnTriggerId'>;

export type BrnPopoverInput = 'mouse' | 'touch' | 'pen' | 'keyboard' | 'hover' | 'focus';

export type BrnHoverTimer = 'hover-open' | 'hover-close' | 'patient-click';

export type BrnHoverPhase = 'impatient' | 'patient' | 'leaving';

export type BrnFocusScope = 'free' | 'trapped';

export type BrnLeavingReturn = 'following' | 'pinned-by-program';

export type BrnPinnedSince = 'trigger-press' | 'early-click' | 'popup-press' | 'program';

export interface BrnPendingOpen {
	trigger: BrnTriggerId;
	via: 'hover' | 'focus';
}

export type BrnScrollBehavior = 'reposition' | 'block' | 'close';

export type BrnScrollLock = 'none' | 'immediate' | 'cover-on-touch';

export type BrnScrollLockTiming = 'immediate' | 'when-covering';

export interface BrnPopoverModality {
	focus: BrnFocusScope;
	blocksPage: boolean;
	scrollLock: BrnScrollLock;
}

export type BrnPopoverReason =
	| 'trigger-press'
	| 'trigger-hover'
	| 'trigger-focus'
	| 'outside-press'
	| 'escape-key'
	| 'close-press'
	| 'focus-out'
	| 'imperative-action'
	| 'none'
	| 'scroll';

export type BrnPopoverOwner =
	| { kind: 'trigger'; trigger: BrnTriggerId; input: BrnPopoverInput }
	| {
			kind: 'program';
			trigger: BrnTriggerId | null;
			fallback: BrnTriggerId | null;
			/** The owning trigger was removed. The popup stays anchored to a new element with this id. */
			removed: BrnTriggerId | null;
	  };

export type BrnPopoverMode =
	| { kind: 'hovering'; phase: Exclude<BrnHoverPhase, 'leaving'> }
	| { kind: 'hovering'; phase: 'leaving'; returnsTo: BrnLeavingReturn }
	| { kind: 'pinned'; since: BrnPinnedSince; pendingOpen: BrnPendingOpen | null };

export type BrnPopoverState =
	| {
			kind: 'closed';
			openRequested: BrnPopoverOwner | null;
			lastReason: BrnPopoverReason | null;
			lastTrigger: BrnTriggerId | null;
			kept: boolean;
			pendingOpen: BrnPendingOpen | null;
	  }
	| {
			kind: 'open';
			owner: BrnPopoverOwner;
			closeRequested: { reason: BrnPopoverReason; focus: BrnFocusTarget | 'final' | null } | null;
			entering: boolean;
			switchedFrom: BrnTriggerId | null;
			modality: BrnPopoverModality;
			mode: BrnPopoverMode;
	  }
	| {
			kind: 'closing';
			owner: BrnPopoverOwner;
			reason: BrnPopoverReason;
			held: boolean;
			pendingOpen: BrnPendingOpen | null;
	  }
	| { kind: 'destroyed' };

export type BrnFocusGuard = 'before-trigger' | 'after-trigger' | 'before-popup' | 'after-popup';

export type BrnPopoverEvent =
	| { type: 'trigger-press'; trigger: BrnTriggerId; input: BrnPopoverInput }
	| { type: 'outside-press'; onFocusable: boolean }
	| { type: 'escape-key' }
	| { type: 'close-press' }
	| { type: 'focus-out' }
	| { type: 'focus-guard'; guard: BrnFocusGuard }
	| { type: 'scroll' }
	| { type: 'trigger-removed'; trigger: BrnTriggerId }
	| { type: 'owner-gone'; trigger: BrnTriggerId }
	| { type: 'trigger-renamed'; from: BrnTriggerId; to: BrnTriggerId }
	| { type: 'trigger-recycled'; trigger: BrnTriggerId; kept: boolean }
	| { type: 'program-open'; trigger: BrnTriggerId | null }
	| { type: 'program-close' }
	| { type: 'open-input'; open: boolean }
	| { type: 'trigger-id-input'; trigger: BrnTriggerId | null }
	| { type: 'hold' }
	| { type: 'enter-started' }
	| { type: 'enter-finished' }
	| { type: 'exit-finished' }
	| { type: 'close-parts-changed' }
	| { type: 'hover-enter'; trigger: BrnTriggerId; delay: number; focus?: boolean }
	| { type: 'hover-move'; trigger: BrnTriggerId; delay: number }
	| { type: 'popup-press' }
	| { type: 'hover-leave'; closeDelay: number; from?: 'trigger' | 'popup' }
	| { type: 'timer-elapsed'; timer: BrnHoverTimer; trigger: BrnTriggerId | null }
	| { type: 'unmount' }
	| { type: 'content-removed' }
	| { type: 'destroyed' };

export type BrnFocusTarget =
	'popup-initial' | 'popup-first' | 'popup-last' | 'trigger' | 'before-open' | 'after-trigger' | 'before-trigger';

export type BrnPopoverCommand =
	| { type: 'mount-view' }
	| { type: 'show-view' }
	| { type: 'hide-view' }
	| { type: 'unmount-view' }
	| { type: 'focus'; target: BrnFocusTarget; trigger: BrnTriggerId | null; input: BrnPopoverInput | null }
	| { type: 'focus-final'; reason: BrnPopoverReason; trigger: BrnTriggerId | null }
	| { type: 'lock-scroll'; when: BrnScrollLockTiming }
	| { type: 'unlock-scroll' }
	| { type: 'show-backdrop'; cutout: BrnTriggerId | null }
	| { type: 'hide-backdrop' }
	| { type: 'make-outside-inert' }
	| { type: 'restore-outside' }
	| { type: 'start-positioning'; anchor: BrnTriggerId | null }
	| { type: 'stop-positioning' }
	| { type: 'enter-tree' }
	| { type: 'leave-tree' }
	| { type: 'emit-change-complete'; open: boolean }
	| { type: 'start-timer'; timer: BrnHoverTimer; ms: number; trigger: BrnTriggerId | null }
	| { type: 'cancel-timer'; timer: BrnHoverTimer };

export interface BrnPopoverChange {
	open: boolean;
	reason: BrnPopoverReason;
	trigger: BrnTriggerId | null;
}

export interface BrnPopoverContext {
	controlled: boolean;
	triggerId: BrnTriggerId | null;
	triggerRenamed: 'follow' | 'close';
	modal: boolean | 'trap-focus';
	closePart: boolean;
	keepMounted: boolean;
	scrollBehavior: BrnScrollBehavior;
	disabledTriggers: ReadonlySet<BrnTriggerId>;
	finalFocus: 'trigger' | 'custom' | 'none';
	closeOnEscape: boolean;
	closeOnOutsidePress: boolean;
}

export interface BrnPopoverStep {
	state: BrnPopoverState;
	commands: readonly BrnPopoverCommand[];
	request: BrnPopoverChange | null;
}

export function isBrnTriggerId(value: string): value is BrnTriggerId {
	return value.length > 0 && !/\s/.test(value);
}

export function toBrnTriggerId(value: string): BrnTriggerId {
	if (!isBrnTriggerId(value)) {
		throw new Error(`BrnPopover: trigger id "${value}" must be non-empty and contain no whitespace.`);
	}
	return value;
}
