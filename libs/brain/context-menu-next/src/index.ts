import {
	BrnMenuArrow,
	BrnMenuCheckboxItem,
	BrnMenuCheckboxItemIndicator,
	BrnMenuCheckboxItemIndicatorPresence,
	BrnMenuGroup,
	BrnMenuGroupLabel,
	BrnMenuItem,
	BrnMenuItemShortcut,
	BrnMenuPopup,
	BrnMenuPortal,
	BrnMenuRadioGroup,
	BrnMenuRadioItem,
	BrnMenuRadioItemIndicator,
	BrnMenuRadioItemIndicatorPresence,
	BrnMenuSeparator,
	BrnSubmenu,
	BrnSubmenuTrigger,
} from '@spartan-ng/brain/menu-next';
import { BrnContextMenu } from './lib/brn-context-menu';
import { BrnContextMenuTrigger } from './lib/brn-context-menu-trigger';

export { BrnContextMenu, type BrnContextMenuPointerFocus } from './lib/brn-context-menu';
export { BrnContextMenuTrigger } from './lib/brn-context-menu-trigger';
export type { BrnContextMenuEvent, BrnContextMenuOpening } from './lib/model/brn-context-menu-guard';

export const BrnContextMenuImports = [
	BrnContextMenu,
	BrnContextMenuTrigger,
	BrnSubmenu,
	BrnSubmenuTrigger,
	BrnMenuPortal,
	BrnMenuPopup,
	BrnMenuArrow,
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
