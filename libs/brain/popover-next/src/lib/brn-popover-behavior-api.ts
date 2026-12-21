import type { BrnInitialFocus } from './brn-popover-api';
import type { BrnPopoverInstant, BrnPopoverPositionerInstant } from './model/brn-popover-derived';
import type { BrnInitialEntry } from './model/brn-popover-entering';
import type { BrnPopupPress } from './model/brn-popover-interacted';
import type {
	BrnBehaviorPlacement,
	BrnFocusLeaveElsewhere,
	BrnFocusRecovery,
	BrnHoverExitCommand,
	BrnHoverOpenFocus,
	BrnModalScrollLock,
	BrnOwnerRemoved,
	BrnPopoverCommand,
	BrnProgramPinRelease,
	BrnTriggerFocused,
	BrnTriggerPress,
} from './model/brn-popover-model';
import type { BrnComponentOutsidePress } from './model/brn-popover-outside-press';
import type { BrnPopoverOwnerChange } from './model/brn-popover-owner-change';
import type { BrnPopoverBubbles, BrnPopoverFinalFocus } from './model/brn-popover-step-model';

export type BrnPopoverAnnouncement = Extract<
	BrnPopoverCommand,
	{ type: 'announce-opened' | 'announce-closed' | 'announce-hidden' | 'announce-positioned' }
>;

export interface BrnPopoverBehavior {
	closeOnEscape(): boolean;
	closeOnOutsidePress(): boolean;
	outsidePress(): BrnComponentOutsidePress;
	closeWatcher(): boolean;
	ignoresAdded(): boolean;
	closeOnFocusOut(): boolean;
	programPinReleasedBy(): BrnProgramPinRelease;
	popupPress(): BrnPopupPress;
	modalScrollLock(): BrnModalScrollLock;
	opensByDefault(): boolean;
	initialEntry(): BrnInitialEntry;
	inheritedInstant(): BrnPopoverInstant | null;
	ownerRemoved(): BrnOwnerRemoved;
	unlistedTriggerPress(): BrnTriggerPress;
	focusLeaveElsewhere(): BrnFocusLeaveElsewhere;
	focusRecovery(): BrnFocusRecovery;
	hoverOpenFocus(): BrnHoverOpenFocus;
	triggerFocus(): BrnTriggerFocused;
	announces(): boolean;
	announced(announcement: BrnPopoverAnnouncement): void;
	mounted(): void;
	initialFocus(): BrnInitialFocus;
	finalFocus(): BrnPopoverFinalFocus;
	role(): 'dialog' | 'alertdialog';
	ownerChanged(change: BrnPopoverOwnerChange): void;
	hoverExit(command: BrnHoverExitCommand): void;
	positionerInstant(): BrnPopoverPositionerInstant;
	bubbles(): BrnPopoverBubbles;
	keepsMounted(): boolean;
	ownsPlacement(): BrnBehaviorPlacement;
}

export type { BrnInitialEntry } from './model/brn-popover-entering';
