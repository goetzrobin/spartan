import { BrnNavigationMenu } from './lib/brn-navigation-menu';
import { BrnNavigationMenuContentElement } from './lib/brn-navigation-menu-content-element';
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
	type BrnNavigationMenuLandmark,
	type BrnNavigationMenuLevel,
	type BrnNavigationMenuOrientation,
	type BrnNavigationMenuStop,
	type BrnNavigationMenuStopPlace,
} from './lib/brn-navigation-menu';
export {
	BRN_NAVIGATION_MENU_DEFAULTS,
	provideBrnNavigationMenuConfig,
	provideBrnNavigationMenuConfigLayer,
	type BrnNavigationMenuConfig,
	type BrnNavigationMenuSettings,
} from './lib/brn-navigation-menu-config';
export { BrnNavigationMenuContentElement } from './lib/brn-navigation-menu-content-element';
export { BrnNavigationMenuInlineTab } from './lib/brn-navigation-menu-inline-tab';
export {
	BRN_NAVIGATION_MENU_PANEL,
	BrnNavigationMenuContent,
	BrnNavigationMenuIcon,
	BrnNavigationMenuItem,
	injectBrnNavigationMenuPanel,
	provideBrnNavigationMenuPanel,
} from './lib/brn-navigation-menu-item';
export { BrnNavigationMenuList } from './lib/brn-navigation-menu-list';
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
	BrnNavigationMenuContentElement,
	BrnNavigationMenuPortal,
	BrnNavigationMenuPopup,
	BrnNavigationMenuViewport,
	BrnNavigationMenuArrow,
	BrnNavigationMenuLink,
] as const;

export type { BrnPopoverChangeDetails as BrnNavigationMenuChangeDetails } from '@spartan-ng/brain/popover-next';
