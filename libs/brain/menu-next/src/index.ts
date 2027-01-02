import { BrnMenu, BrnSubmenu } from './lib/brn-menu';
import { BrnMenuBackdrop } from './lib/brn-menu-backdrop';
import { BrnMenuCheckboxItem, BrnMenuRadioGroup, BrnMenuRadioItem } from './lib/brn-menu-checks';
import { BrnMenuEmpty } from './lib/brn-menu-empty';
import { BrnMenuFilterProvider } from './lib/brn-menu-filter-provider';
import { BrnMenuGroup, BrnMenuGroupLabel, BrnMenuSeparator } from './lib/brn-menu-group';
import { BrnMenuClear, BrnMenuInput } from './lib/brn-menu-input';
import { BrnMenuItem } from './lib/brn-menu-item';
import {
	BrnMenuCheckboxItemIndicator,
	BrnMenuCheckboxItemIndicatorPresence,
	BrnMenuRadioItemIndicator,
	BrnMenuRadioItemIndicatorPresence,
} from './lib/brn-menu-item-indicators';
import { BrnMenuItemShortcut } from './lib/brn-menu-item-shortcut';
import { BrnMenuList } from './lib/brn-menu-list';
import { BrnMenuArrow, BrnMenuPopup, BrnMenuPortal } from './lib/brn-menu-popup';
import { BrnMenuTrigger } from './lib/brn-menu-trigger';
import { BrnMenuViewport, BrnMenuViewportContent } from './lib/brn-menu-viewport';
import { BrnSubmenuTrigger } from './lib/brn-submenu-trigger';

export { BrnMenu, BrnSubmenu } from './lib/brn-menu';
export { BrnMenuBackdrop } from './lib/brn-menu-backdrop';
export {
	BrnMenuCheckboxItem,
	BrnMenuRadioGroup,
	BrnMenuRadioItem,
	type BrnMenuCheckboxItemChangeDetails,
	type BrnMenuRadioGroupChangeDetails,
} from './lib/brn-menu-checks';
export {
	BRN_MENU_DEFAULTS,
	provideBrnMenuConfig,
	provideBrnMenuConfigLayer,
	type BrnMenuConfig,
} from './lib/brn-menu-config';
export { BrnMenuEmpty } from './lib/brn-menu-empty';
export { BrnMenuFilterProvider } from './lib/brn-menu-filter-provider';
export type { BrnMenuAutoHighlight, BrnMenuFilterChangeDetails, BrnMenuFilterFn } from './lib/brn-menu-filter-types';
export { BrnMenuGroup, BrnMenuGroupLabel, BrnMenuSeparator } from './lib/brn-menu-group';
export { BrnMenuHandle, createBrnMenuHandle } from './lib/brn-menu-handle';
export { BrnMenuClear, BrnMenuInput } from './lib/brn-menu-input';
export { BrnMenuItem, type BrnMenuChangeReason, type BrnMenuItemActivateDetails } from './lib/brn-menu-item';
export {
	BrnMenuCheckboxItemIndicator,
	BrnMenuCheckboxItemIndicatorPresence,
	BrnMenuRadioItemIndicator,
	BrnMenuRadioItemIndicatorPresence,
} from './lib/brn-menu-item-indicators';
export { type BrnMenuItemRole } from './lib/brn-menu-item-kind';
export { BrnMenuItemShortcut } from './lib/brn-menu-item-shortcut';
export { BrnMenuList } from './lib/brn-menu-list';
export { BrnMenuArrow, BrnMenuPopup, BrnMenuPortal, provideBrnMenuPortalOwner } from './lib/brn-menu-popup';
export {
	BRN_MENU_KEY_RELAY,
	BrnMenuStore,
	provideBrnMenuStore,
	type BrnMenuHighlightDetails,
	type BrnMenuItemRef,
	type BrnMenuKeyRelay,
	type BrnMenuOptions,
	type BrnMenuRelayed,
} from './lib/brn-menu-store';
export { BrnMenuTrigger } from './lib/brn-menu-trigger';
export { BrnMenuViewport, BrnMenuViewportContent } from './lib/brn-menu-viewport';
export { BrnSubmenuTrigger } from './lib/brn-submenu-trigger';
export { brnMenuNextIndex, type BrnMenuMove, type BrnMenuOrientation } from './lib/model/brn-menu-navigation';
export { BRN_TYPEAHEAD_IDLE, brnIsTyping, brnTypeahead } from './lib/model/brn-menu-typeahead';

export const BrnMenuImports = [
	BrnMenu,
	BrnSubmenu,
	BrnMenuTrigger,
	BrnSubmenuTrigger,
	BrnMenuPortal,
	BrnMenuPopup,
	BrnMenuList,
	BrnMenuFilterProvider,
	BrnMenuInput,
	BrnMenuClear,
	BrnMenuEmpty,
	BrnMenuArrow,
	BrnMenuViewport,
	BrnMenuViewportContent,
	BrnMenuBackdrop,
	BrnMenuItem,
	BrnMenuItemShortcut,
	BrnMenuCheckboxItem,
	BrnMenuCheckboxItemIndicator,
	BrnMenuCheckboxItemIndicatorPresence,
	BrnMenuRadioGroup,
	BrnMenuRadioItem,
	BrnMenuRadioItemIndicator,
	BrnMenuRadioItemIndicatorPresence,
	BrnMenuGroup,
	BrnMenuGroupLabel,
	BrnMenuSeparator,
] as const;
