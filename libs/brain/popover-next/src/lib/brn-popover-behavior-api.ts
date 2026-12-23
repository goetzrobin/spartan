import type { BrnCloseReaction } from '@spartan-ng/brain/core';
import type { BrnInitialFocus } from './brn-popover-api';
import type { BrnPopoverInstant, BrnPopoverPositionerInstant } from './model/brn-popover-derived';
import type { BrnInitialEntry } from './model/brn-popover-entering';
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
	BrnPopoverChangeReason,
	BrnPopoverCommand,
	BrnPopoverContext,
	BrnProgramPinRelease,
	BrnTriggerFocused,
	BrnTriggerPress,
} from './model/brn-popover-model';
import type { BrnNamedOutsidePress, BrnOutsidePressScene } from './model/brn-popover-outside-press';
import type { BrnPopoverOwnerChange } from './model/brn-popover-owner-change';
import type { BrnPopoverBubbles, BrnPopoverFinalFocus } from './model/brn-popover-step-model';

export type BrnPopoverAnnouncement = Extract<
	BrnPopoverCommand,
	{ type: 'announce-opened' | 'announce-closed' | 'announce-hidden' | 'announce-positioned' }
>;

export type BrnPopoverBehaviorContext = Pick<
	BrnPopoverContext,
	| 'closeOnEscape'
	| 'closeOnOutsidePress'
	| 'ignoresAdded'
	| 'closeOnFocusOut'
	| 'refusesClose'
	| 'programPinReleasedBy'
	| 'popupPress'
	| 'ownerRemoved'
	| 'unlistedTriggerPress'
	| 'focusLeaveElsewhere'
	| 'focusRecovery'
	| 'hoverOpenFocus'
	| 'pointerReversal'
	| 'triggerFocus'
	| 'announces'
	| 'bubbles'
	| 'behaviorOwnsPlacement'
>;

export interface BrnPopoverBehavior {
	closeOnEscape(): boolean;
	closeOnOutsidePress(): boolean;
	outsidePress(scene: BrnOutsidePressScene): BrnNamedOutsidePress;
	closeWatcher(): boolean;
	ignoresAdded(): boolean;
	closeOnFocusOut(): boolean;
	refusesClose(): readonly BrnPopoverChangeReason[];
	programPinReleasedBy(): BrnProgramPinRelease;
	popupPress(): BrnPopupPress;
	modalScrollLock(): BrnModalScrollLock;
	opensByDefault(): boolean;
	initialEntry(): BrnInitialEntry;
	inheritedInstant(): BrnPopoverInstant | null;
	ownerRemoved(): BrnOwnerRemoved;
	unlistedTriggerPress(): BrnTriggerPress;
	focusLeaveElsewhere(): BrnFocusLeaveElsewhere;
	nestedHover(): BrnNestedHover;
	focusRecovery(): BrnFocusRecovery;
	hoverOpenFocus(): BrnHoverOpenFocus;
	pointerReversal(): BrnCloseReaction;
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

export type BrnNamedPopoverBehavior = Partial<BrnPopoverBehavior> & Pick<BrnPopoverBehavior, 'outsidePress'>;

export type BrnAddedPopoverBehavior = Omit<Partial<BrnPopoverBehavior>, 'outsidePress'> & {
	readonly outsidePress?: never;
};
