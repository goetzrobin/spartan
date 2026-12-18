import type { TemplateRef } from '@angular/core';
import type { BrnActivationDirection } from '@spartan-ng/brain/core';
import type { BrnTriggerId } from '@spartan-ng/brain/popover-next';
import type { BrnNavigationMenu } from './brn-navigation-menu';

export type BrnNavigationMenuDirection = BrnActivationDirection;

export interface BrnNavigationMenuStop {
	readonly element: HTMLElement;
	readonly menu: BrnNavigationMenu;
	readonly item: BrnNavigationMenuItemRef | null;
	readonly place: BrnNavigationMenuStopPlace;
	readonly panel: BrnNavigationMenuItemRef | null;
	disabled(): boolean;
}

export type BrnNavigationMenuStopPlace = 'list' | 'panel';

export interface BrnNavigationMenuItemRef {
	readonly element: HTMLElement;
	value(): unknown;
	trigger(): BrnTriggerId | null;
	template(): TemplateRef<unknown> | null;
	keepMounted(): boolean;
}

export type BrnNavigationMenuViewportRef = object;
