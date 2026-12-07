import { BrnNavigationMenu } from './lib/brn-navigation-menu';
import { BrnNavigationMenuContent, BrnNavigationMenuIcon, BrnNavigationMenuItem } from './lib/brn-navigation-menu-item';
import { BrnNavigationMenuList } from './lib/brn-navigation-menu-list';
import {
	BrnNavigationMenuArrow,
	BrnNavigationMenuLink,
	BrnNavigationMenuPopup,
	BrnNavigationMenuPortal,
	BrnNavigationMenuViewport,
} from './lib/brn-navigation-menu-popup';
import { BrnNavigationMenuTrigger } from './lib/brn-navigation-menu-trigger';

export {
	BrnNavigationMenu,
	type BrnNavigationMenuDirection,
	type BrnNavigationMenuItemRef,
	type BrnNavigationMenuOrientation,
} from './lib/brn-navigation-menu';
export {
	BRN_NAVIGATION_MENU_DEFAULTS,
	provideBrnNavigationMenuConfig,
	type BrnNavigationMenuConfig,
} from './lib/brn-navigation-menu-config';
export { BrnNavigationMenuContent, BrnNavigationMenuIcon, BrnNavigationMenuItem } from './lib/brn-navigation-menu-item';
export { BrnNavigationMenuList, type BrnNavigationMenuStop } from './lib/brn-navigation-menu-list';
export {
	BrnNavigationMenuArrow,
	BrnNavigationMenuLink,
	BrnNavigationMenuPopup,
	BrnNavigationMenuPortal,
	BrnNavigationMenuViewport,
} from './lib/brn-navigation-menu-popup';
export { BrnNavigationMenuTrigger } from './lib/brn-navigation-menu-trigger';

export const BrnNavigationMenuImports = [
	BrnNavigationMenu,
	BrnNavigationMenuList,
	BrnNavigationMenuItem,
	BrnNavigationMenuTrigger,
	BrnNavigationMenuIcon,
	BrnNavigationMenuContent,
	BrnNavigationMenuPortal,
	BrnNavigationMenuPopup,
	BrnNavigationMenuViewport,
	BrnNavigationMenuArrow,
	BrnNavigationMenuLink,
] as const;
