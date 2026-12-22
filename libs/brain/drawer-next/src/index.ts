import { BrnDrawer } from './lib/brn-drawer';
import { BrnDrawerVirtualKeyboardProvider } from './lib/brn-drawer-keyboard-part';
import {
	BrnDrawerBackdrop,
	BrnDrawerClose,
	BrnDrawerContent,
	BrnDrawerDescription,
	BrnDrawerPopup,
	BrnDrawerPortal,
	BrnDrawerTitle,
	BrnDrawerTrigger,
} from './lib/brn-drawer-parts';
import { BrnDrawerIndent, BrnDrawerIndentBackground, BrnDrawerProvider } from './lib/brn-drawer-provider';
import { BrnDrawerSwipeArea } from './lib/brn-drawer-swipe-area-part';
import { BrnDrawerViewport } from './lib/brn-drawer-viewport';

export {
	BrnPopoverHandle as BrnDrawerHandle,
	createBrnPopoverHandle as createBrnDrawerHandle,
} from '@spartan-ng/brain/popover-next';
export type { BrnPopoverChangeDetails as BrnDrawerChangeDetails } from '@spartan-ng/brain/popover-next';
export { BrnDrawer } from './lib/brn-drawer';
export { BRN_DRAWER_CONTENT_ATTRIBUTE, BRN_DRAWER_SWIPE_IGNORE_ATTRIBUTE } from './lib/brn-drawer-dom';
export { BrnDrawerVirtualKeyboardProvider } from './lib/brn-drawer-keyboard-part';
export { BRN_DRAWER_KEYBOARD_INSET } from './lib/brn-drawer-keyboard-runner';
export {
	BrnDrawerBackdrop,
	BrnDrawerClose,
	BrnDrawerContent,
	BrnDrawerDescription,
	BrnDrawerPopup,
	BrnDrawerPortal,
	BrnDrawerTitle,
	BrnDrawerTrigger,
} from './lib/brn-drawer-parts';
export {
	BRN_DRAWER_PROVIDER,
	BrnDrawerIndent,
	BrnDrawerIndentBackground,
	BrnDrawerProvider,
	type BrnDrawerProviderRef,
	type BrnDrawerVisualSource,
} from './lib/brn-drawer-provider';
export { BrnDrawerSwipeArea } from './lib/brn-drawer-swipe-area-part';
export {
	BRN_DRAWER_ROOT,
	type BrnDrawerRootRef,
	type BrnDrawerSnapPointChangeDetails,
	type BrnDrawerSnapPointChangeReason,
} from './lib/brn-drawer-token';
export { BrnDrawerSwipeEvents, BrnDrawerViewport } from './lib/brn-drawer-viewport';
export * from './lib/model/brn-drawer-decision';
export * from './lib/model/brn-drawer-derived';
export * from './lib/model/brn-drawer-gesture';
export * from './lib/model/brn-drawer-keyboard';
export * from './lib/model/brn-drawer-keyboard-align';
export * from './lib/model/brn-drawer-keyboard-model';
export * from './lib/model/brn-drawer-keyboard-viewport';
export * from './lib/model/brn-drawer-model';
export * from './lib/model/brn-drawer-nesting';
export * from './lib/model/brn-drawer-program';
export * from './lib/model/brn-drawer-provider';
export * from './lib/model/brn-drawer-registry';
export * from './lib/model/brn-drawer-release';
export * from './lib/model/brn-drawer-snap-points';
export * from './lib/model/brn-drawer-steps';
export * from './lib/model/brn-drawer-swipe-area';
export * from './lib/model/brn-drawer-swipe-area-derived';
export type { BrnDrawerSwipeAreasState } from './lib/model/brn-drawer-swipe-areas';
export type { BrnDrawerSwipeDriver } from './lib/model/brn-drawer-swipe-driver';

export const BrnDrawerImports = [
	BrnDrawer,
	BrnDrawerTrigger,
	BrnDrawerPortal,
	BrnDrawerBackdrop,
	BrnDrawerViewport,
	BrnDrawerPopup,
	BrnDrawerContent,
	BrnDrawerClose,
	BrnDrawerTitle,
	BrnDrawerDescription,
	BrnDrawerProvider,
	BrnDrawerIndent,
	BrnDrawerIndentBackground,
	BrnDrawerSwipeArea,
	BrnDrawerVirtualKeyboardProvider,
] as const;
