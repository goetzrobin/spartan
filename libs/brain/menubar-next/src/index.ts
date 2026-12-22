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
import { BrnMenubar } from './lib/brn-menubar';
import { BrnMenubarMenu } from './lib/brn-menubar-menu';
import { BrnMenubarTrigger } from './lib/brn-menubar-trigger';

export { BrnMenubar, type BrnMenubarEntry, type BrnMenubarInput } from './lib/brn-menubar';
export {
	injectBrnMenubarConfig,
	provideBrnMenubarConfig,
	provideBrnMenubarConfigLayer,
	type BrnMenubarConfig,
} from './lib/brn-menubar-config';
export { BrnMenubarMenu } from './lib/brn-menubar-menu';
export { BrnMenubarTrigger } from './lib/brn-menubar-trigger';

export const BrnMenubarImports = [
	BrnMenubar,
	BrnMenubarMenu,
	BrnMenubarTrigger,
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
