import { InjectionToken, type Signal } from '@angular/core';
import type { BrnHighlightReason, BrnUnhighlightCause } from '@spartan-ng/brain/core';
import type { BrnMenuStore } from './brn-menu-store';
import type { BrnMenuItemFocusability, BrnMenuOrientation } from './model/brn-menu-navigation';

export interface BrnMenuHighlightDetails {
	/** The item now highlighted, or null when no item is. */
	readonly item: HTMLElement | null;
	readonly reason: BrnHighlightReason;
	/** The DOM event that led to the change, or null when none did. */
	readonly event: Event | null;
	readonly label: string | null;
}

export interface BrnMenuHighlightReporter {
	reportHighlight(details: BrnMenuHighlightDetails): void;
}

/** Provided by the directive that owns a menu's store and reports its highlight changes. */
export const BRN_MENU_HIGHLIGHT_REPORTER = new InjectionToken<BrnMenuHighlightReporter>('BrnMenuHighlightReporter');

export interface BrnMenuItemRef {
	readonly element: HTMLElement;
	id(): string | null;
	group(): string | null;
	/** Whether the app hides the item, or its group. */
	hidden(): boolean;
	press(cause: KeyboardEvent): void;
	/** Hands the item a key the input holds, for the submenu it opens. */
	relay(cause: KeyboardEvent): void;
	focusability(): BrnMenuItemFocusability;
	label(): string | null;
	submenu(): BrnMenuStore | null;
	unhighlighted(cause: BrnUnhighlightCause): void;
	rested(): void;
	abandoned(): void;
}

export interface BrnMenuListRef {
	readonly element: HTMLElement;
	readonly id: Signal<string>;
}

export interface BrnMenuOptions {
	loopFocus(): boolean;
	orientation(): BrnMenuOrientation;
	highlightItemOnHover(): boolean;
	disabled(): boolean;
	skipDisabled(): boolean;
}

export const BRN_MENU_OPTIONS = new InjectionToken<BrnMenuOptions>('BrnMenuOptions');

export const BRN_MENU_PARENT = new InjectionToken<BrnMenuStore | null>('BrnMenuParent');

export type BrnMenuRelayed = 'handled' | 'close' | 'unhandled';

export type BrnMenuKeyRelay = (event: KeyboardEvent) => BrnMenuRelayed;

export const BRN_MENU_KEY_RELAY = new InjectionToken<BrnMenuKeyRelay>('BrnMenuKeyRelay');
