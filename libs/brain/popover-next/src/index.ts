import { BrnPopover } from './lib/brn-popover';
import { BrnPopoverArrow } from './lib/brn-popover-arrow';
import { BrnPopoverClose, BrnPopoverDescription, BrnPopoverPopup, BrnPopoverTitle } from './lib/brn-popover-parts';
import { BrnPopoverPortal } from './lib/brn-popover-portal';
import { BrnPopoverRoot } from './lib/brn-popover-root';
import { BrnPopoverTrigger } from './lib/brn-popover-trigger';
import { BrnPopoverViewport, BrnPopoverViewportContent } from './lib/brn-popover-viewport';

export { BrnPopover } from './lib/brn-popover';
export type {
	BrnFinalFocus,
	BrnInitialFocus,
	BrnPopoverApi,
	BrnPopoverChangeDetails,
	BrnPopoverContainer,
	BrnPopoverPortalContext,
} from './lib/brn-popover-api';
export { BrnPopoverArrow } from './lib/brn-popover-arrow';
export { BrnIsolateForm, BrnJoinForm, provideBrnPopoverFormIsolation } from './lib/brn-popover-forms';
export { BrnPopoverHandle, createBrnPopoverHandle, type BrnHandleRegistration } from './lib/brn-popover-handle';
export { BrnPopoverClose, BrnPopoverDescription, BrnPopoverPopup, BrnPopoverTitle } from './lib/brn-popover-parts';
export { BrnPopoverPopupBase } from './lib/brn-popover-popup-base';
export { BRN_POPOVER_CONTAINER, BrnPopoverPortal } from './lib/brn-popover-portal';
export {
	BRN_POPOVER_POSITIONER_CLASS,
	injectBrnPopoverPositionerClass,
	provideBrnPopoverPositionerClass,
} from './lib/brn-popover-positioner-class';
export { BRN_POPOVER_HANDLE_SOURCE, type BrnPopoverHandleSource } from './lib/brn-popover-relations';
export {
	BrnPopoverTrigger,
	brnRegisteredId,
	brnRegisteredOwner,
	brnUnregister,
	type BrnTriggerRegistration,
} from './lib/brn-popover-trigger';
export { BrnPopoverTriggerCell, type BrnTriggerCellOwner } from './lib/brn-popover-trigger-cell';
export {
	BrnPopoverViewport,
	BrnPopoverViewportContent,
	type BrnPopoverViewportNodes,
} from './lib/brn-popover-viewport';
export {
	injectBrnPopover,
	injectBrnPopoverWithPosition,
	type BrnPopoverPosition,
	type BrnPopoverPositionKey,
	type InjectBrnPopoverConfig,
} from './lib/inject-brn-popover';
export {
	brnDragOutsidePress,
	brnSloppyMouseOutsidePress,
	brnSloppyOutsidePress,
} from './lib/model/brn-overlay-press-policy';
export { BRN_FINAL_FOCUS_TRIGGER } from './lib/model/brn-popover-context';
export type { BrnFinalFocusWhen, BrnFocusable, BrnPressedControl } from './lib/model/brn-popover-focus-model';
export type { BrnInsideDuring } from './lib/model/brn-popover-insides';
export type {
	BrnDismissReason,
	BrnFocusDestination,
	BrnFocusRecovery,
	BrnFocusRing,
	BrnFocusWhen,
	BrnHoverExitCommand,
	BrnHoverOpenFocus,
	BrnHoverVia,
	BrnOwnerRemoved,
	BrnPopoverChangeReason,
	BrnPopoverOpenedBy,
	BrnPopoverOwnerCloseReason,
	BrnPopoverOwnerOpenReason,
	BrnPopoverState,
	BrnPressInput,
	BrnReleaseTiming,
	BrnTriggerPress,
} from './lib/model/brn-popover-model';
export type {
	BrnNamedOutsidePress,
	BrnOutsidePressScene,
	BrnOutsidePressSetting,
	BrnOverlayPressPolicy,
} from './lib/model/brn-popover-outside-press';
export type { BrnPopoverBubbles, BrnPopoverFinalFocus } from './lib/model/brn-popover-step-model';
export { brnPressedControlOn } from './lib/overlay-tree/brn-overlay-press';
export { brnPhysicalSide } from './lib/positioning/brn-placement';
export type {
	BrnAlign,
	BrnAlignCollision,
	BrnFallbackAxisSide,
	BrnLogicalSide,
	BrnOffset,
	BrnOffsetData,
	BrnPlacement,
	BrnSide,
	BrnSideCollision,
	BrnSideSetting,
} from './lib/positioning/brn-placement';
export {
	BRN_POPOVER_DEFAULTS,
	provideBrnPopoverConfig,
	provideBrnPopoverConfigLayer,
	type BrnPopoverConfig,
	type BrnPopoverOptions,
	type BrnPopoverSetting,
	type BrnScrollBehavior,
} from './lib/settings/brn-popover-settings';

export const BrnPopoverImports = [
	BrnPopover,
	BrnPopoverRoot,
	BrnPopoverTrigger,
	BrnPopoverPortal,
	BrnPopoverPopup,
	BrnPopoverClose,
	BrnPopoverTitle,
	BrnPopoverDescription,
	BrnPopoverArrow,
	BrnPopoverViewport,
	BrnPopoverViewportContent,
] as const;

export { BRN_POPOVER_ANCHOR_SOURCE, type BrnPopoverAnchorSource } from './lib/brn-popover-anchor-source';
export type { BrnPopoverAnnouncement, BrnPopoverBehavior, BrnPopoverOwnerChange } from './lib/brn-popover-behavior';
export { BrnPopoverGroup, type BrnPopoverGroupMember, type BrnPopoverGroupMembership } from './lib/brn-popover-group';
export { BrnPopoverIds } from './lib/brn-popover-ids';
export { brnMilliseconds, brnMsInput, brnOptionalMilliseconds, brnPressInput } from './lib/brn-popover-inputs';
export { injectBrnPopoverInstantRule, provideBrnPopoverInstantRule } from './lib/brn-popover-instant-rule';
export { BRN_POPOVER_PARENT, type BrnNestedPopover } from './lib/brn-popover-nesting';
export {
	provideBrnPopoverObserver,
	type BrnPopoverObserver,
	type BrnPopoverOutcome,
	type BrnPopoverTransition,
} from './lib/brn-popover-observer';
export { provideBrnPopoverFamily, provideBrnPopoverParent } from './lib/brn-popover-parent';
export {
	BRN_POPOVER_PORTAL_OWNER,
	provideBrnPopoverPortalOwner,
	type BrnPortalOwnerRole,
} from './lib/brn-popover-portal-owner';
export {
	BRN_POPOVER_ADAPTIVE_ORIGIN,
	BRN_POPOVER_MODAL,
	BRN_POPOVER_ROOT_BOUNDARY,
	BRN_POPOVER_SURFACE,
	type BrnPopoverSurface,
} from './lib/brn-popover-positioning';
export { BrnPopoverRoot } from './lib/brn-popover-root';
export type { BrnPopoverSizedViewport, BrnPopoverSizer } from './lib/brn-popover-sizer';
export { brnTabbables } from './lib/brn-popover-tabbables';
export { brnPointAnchor, type BrnAnchor, type BrnVirtualAnchor } from './lib/brn-popover-virtual-anchor';
export { brnDecisionAwaitsOpenInput, brnDecisionCloses, brnDecisionOpens } from './lib/model/brn-popover-decision';
export {
	brnPopoverAnchorTrigger,
	brnPopoverInstant,
	brnPopoverPresent,
	type BrnPopoverInstant,
} from './lib/model/brn-popover-derived';
export { brnPopoverChangedByHover } from './lib/model/brn-popover-hover-change';
export { brnInlinePopup, type BrnInlinePopup } from './lib/model/brn-popover-inline';
export {
	toBrnTriggerId,
	type BrnBehaviorPlacement,
	type BrnGestureRelease,
	type BrnInstantRule,
	type BrnPopoverCommand,
	type BrnPopoverPlacedBy,
	type BrnPressAction,
	type BrnTriggerFocused,
	type BrnTriggerId,
} from './lib/model/brn-popover-model';
export { brnPopoverPlacedBy } from './lib/model/brn-popover-placed-by';
export { brnReleaseTimingOf } from './lib/model/brn-popover-release';
export { BRN_POPOVER_AUTO_RESIZE, BRN_POPOVER_FIXED_SIZE } from './lib/model/brn-popover-size';
export type {
	BrnPopoverSizeBox,
	BrnPopoverSizeContext,
	BrnPopoverSizeEvent,
	BrnPopoverSizeOutsideEvent,
} from './lib/model/brn-popover-size';
export {
	brnInitialSwipeGuard,
	brnSwipeGuardAllowsOutsidePress,
	nextBrnSwipeGuard,
	type BrnPopoverSwipeGuardEvent,
	type BrnPopoverSwipeGuardOutsideEvent,
	type BrnPopoverSwipeGuardSource,
	type BrnPopoverSwipeGuardState,
} from './lib/model/brn-popover-swipe-guard';
export type { BrnOverlayOrigin } from './lib/overlay-tree/brn-overlay-registration';
export { BrnOverlayTree } from './lib/overlay-tree/brn-overlay-tree';
export type { BrnFloatMethod, BrnFloatRootBoundary, BrnFloatSettings } from './lib/positioning/brn-float';
export {
	brnFollowFloat,
	type BrnFloatFollows,
	type BrnFloatPlaced,
	type BrnFloatTarget,
} from './lib/positioning/brn-float-follow';
