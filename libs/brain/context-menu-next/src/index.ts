import {
	BrnMenuArrow,
	BrnMenuCheckboxItem,
	BrnMenuCheckboxItemIndicator,
	BrnMenuContent,
	BrnMenuGroup,
	BrnMenuGroupLabel,
	BrnMenuItem,
	BrnMenuItemShortcut,
	BrnMenuPortal,
	BrnMenuRadioGroup,
	BrnMenuRadioItem,
	BrnMenuRadioItemIndicator,
	BrnMenuSeparator,
	BrnSubmenu,
	BrnSubmenuTrigger,
} from '@spartan-ng/brain/menu-next';
import { BrnContextMenu } from './lib/brn-context-menu';
import { BrnContextMenuTrigger } from './lib/brn-context-menu-trigger';

export { BrnContextMenu, type BrnContextMenuPointerFocus } from './lib/brn-context-menu';
export { BrnContextMenuTrigger } from './lib/brn-context-menu-trigger';
export type {
	BrnContextMenuOpening,
	BrnOutsidePressGuardEvent,
	BrnOutsidePressGuardOutsideEvent,
} from './lib/model/brn-context-menu-guard';

export const BrnContextMenuImports = [
	BrnContextMenu,
	BrnContextMenuTrigger,
	BrnSubmenu,
	BrnSubmenuTrigger,
	BrnMenuPortal,
	BrnMenuContent,
	BrnMenuArrow,
	BrnMenuItem,
	BrnMenuItemShortcut,
	BrnMenuCheckboxItem,
	BrnMenuCheckboxItemIndicator,
	BrnMenuRadioGroup,
	BrnMenuRadioItem,
	BrnMenuRadioItemIndicator,
	BrnMenuGroup,
	BrnMenuGroupLabel,
	BrnMenuSeparator,
] as const;
