import { InjectionToken } from '@angular/core';
import type { BrnUnhighlightCause } from '@spartan-ng/brain/core';
import type { BrnMenuStore } from './brn-menu-store';

export const BRN_MENU_ITEM_LIST = new InjectionToken<BrnMenuStore>('BrnMenuItemList');

export type BrnMenuItemRole = 'menuitem' | 'menuitemcheckbox' | 'menuitemradio';

export interface BrnMenuItemKind {
	readonly role: BrnMenuItemRole;
	readonly closesByDefault: boolean;
	readonly submenu: BrnMenuStore | null;
	groupDisabled(): boolean;
	rested(): void;
	unhighlighted(cause: BrnUnhighlightCause): void;
	abandoned(): void;
	submenuKeyPressed(cause: KeyboardEvent): boolean;
}

export const BRN_MENU_ITEM_KIND = new InjectionToken<BrnMenuItemKind>('BrnMenuItemKind');

export const BRN_MENU_PLAIN_ITEM: BrnMenuItemKind = {
	role: 'menuitem',
	closesByDefault: true,
	submenu: null,
	groupDisabled: () => false,
	rested: () => undefined,
	unhighlighted: () => undefined,
	abandoned: () => undefined,
	submenuKeyPressed: () => false,
};
