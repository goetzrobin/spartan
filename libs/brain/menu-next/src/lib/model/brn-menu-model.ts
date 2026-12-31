import type {
	BrnCloseReaction,
	BrnHighlightReason,
	BrnMs,
	BrnOpenHighlight,
	BrnPoint,
	BrnPx,
	BrnSide,
	BrnTextDirection,
	BrnUnhighlightCause,
} from '@spartan-ng/brain/core';
import {
	BRN_FILTER_NO_KEY_RESULT,
	type BrnFilterContext,
	type BrnFilterFocusSource,
	type BrnFilterKeyPress,
	type BrnFilterKeyResult,
} from '@spartan-ng/brain/core/pure';
import type { BrnPopoverChangeReason } from '@spartan-ng/brain/popover-next';
import {
	type BrnMenuFilterCommand,
	type BrnMenuFilterEvent,
	type BrnMenuFocus,
	type BrnMenuSubmenuReason,
	brnMenuFocusHighlighted,
	brnMenuFocusItems,
	brnMenuFocusReason,
	brnMenuRovingFocus,
} from './brn-menu-focus-state';
import type { BrnMenuItemFocusability, BrnMenuMove, BrnMenuOrientation } from './brn-menu-navigation';
import type { BrnBox } from './brn-menu-safe-polygon';
import { BRN_TYPEAHEAD_IDLE, type BrnTypeaheadState, brnIsTyping } from './brn-menu-typeahead';

export interface BrnMenuEntry<Item> {
	readonly item: Item;
	readonly focusability: BrnMenuItemFocusability;
	readonly label: string | null;
}

export type BrnMenuPending = BrnOpenHighlight;

export type BrnMenuRenderedFocus = 'inside' | 'outside';

export type BrnMenuReversal =
	{ readonly kind: 'ignored' } | { readonly kind: 'closes'; readonly toward: BrnSide; readonly lastOnPath: BrnPoint };

export interface BrnMenuPath<Item> {
	readonly polygon: readonly BrnPoint[];
	readonly trigger: Item;
	readonly reversal: BrnMenuReversal;
}

export type BrnMenuGrace<Item> =
	| { readonly kind: 'none' }
	| { readonly kind: 'armed'; readonly path: BrnMenuPath<Item> }
	| { readonly kind: 'idling'; readonly path: BrnMenuPath<Item> }
	| { readonly kind: 'resting'; readonly path: BrnMenuPath<Item>; readonly item: Item | null };

export type BrnMenuCorridor<Item> = Exclude<BrnMenuGrace<Item>, { readonly kind: 'none' }>;

export type BrnMenuPointerMotion<Item> =
	| { readonly kind: 'unmoved' }
	| { readonly kind: 'entry-deferred'; readonly item: Item }
	| { readonly kind: 'moved'; readonly over: Item | null };

export interface BrnMenuBase<Item, Input = never> {
	readonly focus: BrnMenuFocus<Item, Input>;
	readonly direction: BrnTextDirection;
	/** Where the pointer last moved over the open menu; a move to the same point is stationary. */
	readonly pointer: BrnPoint | null;
}

export type BrnMenuState<Item, Input = never> =
	| ({ readonly kind: 'idle' } & BrnMenuBase<Item, Input>)
	| ({ readonly kind: 'opening'; readonly pending: BrnMenuPending } & BrnMenuBase<Item, Input>)
	| ({
			readonly kind: 'browsing';
			readonly typeahead: BrnTypeaheadState;
			readonly grace: BrnMenuGrace<Item>;
			readonly motion: BrnMenuPointerMotion<Item>;
	  } & BrnMenuBase<Item, Input>)
	| { readonly kind: 'destroyed' };

export type BrnMenuLive<Item, Input = never> = Exclude<BrnMenuState<Item, Input>, { readonly kind: 'destroyed' }>;

export type BrnMenuBrowsing<Item, Input = never> = Extract<BrnMenuState<Item, Input>, { readonly kind: 'browsing' }>;

export type BrnMenuOpenedBy = 'keyboard' | 'pointer' | 'program';

export type BrnMenuEvent<Item, Input = never> =
	| { readonly type: 'item-registered'; readonly item: Item }
	| { readonly type: 'item-unregistered'; readonly item: Item }
	| { readonly type: 'opening'; readonly highlight: BrnMenuPending }
	| { readonly type: 'popup-mounted'; readonly direction: BrnTextDirection | null }
	| {
			readonly type: 'rendered';
			readonly open: boolean;
			readonly focus: BrnMenuRenderedFocus;
			readonly entries: readonly BrnMenuEntry<Item>[];
	  }
	| { readonly type: 'key-moved'; readonly move: BrnMenuMove; readonly entries: readonly BrnMenuEntry<Item>[] }
	| {
			readonly type: 'typed';
			readonly key: string;
			readonly at: number;
			readonly entries: readonly BrnMenuEntry<Item>[];
	  }
	| { readonly type: 'item-focused'; readonly item: Item }
	| { readonly type: 'item-blurred'; readonly item: Item }
	| { readonly type: 'pointer-left-item'; readonly item: Item; readonly toItem: boolean; readonly submenuOpen: boolean }
	| {
			readonly type: 'trigger-pointer-left';
			readonly item: Item;
			readonly toSubmenu: boolean;
			readonly exit: BrnPoint;
			readonly from: BrnBox;
			readonly to: BrnBox | null;
			readonly pointerReversal: BrnCloseReaction;
	  }
	| {
			readonly type: 'pointer-entered';
			readonly point: BrnPoint;
			readonly item: Item | null;
			readonly hover: BrnMenuHoverTiming;
	  }
	| {
			readonly type: 'pointer-moved';
			readonly point: BrnPoint;
			readonly item: Item | null;
			/** The item may take focus from the pointer: it is reachable and no text entry holds focus. */
			readonly focusable: boolean;
	  }
	| { readonly type: 'popup-pointer-moved'; readonly point: BrnPoint; readonly rows: readonly BrnBox[] }
	| { readonly type: 'popup-pointer-left' }
	| { readonly type: 'submenu-pointer-entered'; readonly item: Item | null }
	| { readonly type: 'submenu-activated'; readonly item: Item; readonly reason: BrnMenuSubmenuReason }
	| { readonly type: 'submenu-entered'; readonly item: Item }
	| { readonly type: 'submenu-left'; readonly item: Item; readonly reason: BrnMenuSubmenuReason }
	| { readonly type: 'submenu-opened'; readonly item: Item }
	| {
			readonly type: 'submenu-closed';
			readonly item: Item;
			readonly by: BrnPopoverChangeReason;
			readonly focus: BrnMenuRenderedFocus;
	  }
	| { readonly type: 'focused-submenu-trigger-pointed'; readonly item: Item }
	| {
			readonly type: 'submenu-key-closed';
			readonly item: Item;
			readonly key: string;
			readonly focus: BrnMenuRenderedFocus;
			readonly entries: readonly BrnMenuEntry<Item>[];
	  }
	| { readonly type: 'popup-unmounted' }
	| { readonly type: 'rest-elapsed'; readonly item: Item | null }
	| { readonly type: 'idle-elapsed' }
	| { readonly type: 'opened'; readonly by: BrnMenuOpenedBy }
	| { readonly type: 'closed' }
	| { readonly type: 'hidden' }
	| { readonly type: 'filter'; readonly event: BrnMenuFilterEvent<Item> }
	| { readonly type: 'input-rendered'; readonly input: Input }
	| { readonly type: 'input-removed'; readonly input: Input }
	| {
			readonly type: 'input-key-pressed';
			readonly press: BrnFilterKeyPress;
			/** The items no arrow key reaches now: the page does not show them, or they are natively disabled. */
			readonly unreachable: readonly Item[];
	  }
	| { readonly type: 'focus-off-input'; readonly via: BrnMenuFocusOffInput }
	| { readonly type: 'input-focus-returned' }
	| { readonly type: 'input-return-rendered'; readonly inputFocused: boolean }
	| { readonly type: 'input-focused'; readonly from: BrnFilterFocusSource }
	| { readonly type: 'item-hidden'; readonly item: Item }
	| { readonly type: 'auto-highlight-changed' }
	| { readonly type: 'items-changed' }
	| { readonly type: 'content-mutated' }
	| { readonly type: 'items-settled' }
	| { readonly type: 'destroyed' };

export type BrnMenuOutsideEvent = Extract<BrnMenuEvent<unknown>, { type: 'opening' | 'key-moved' }>;

export type BrnMenuFocusScroll = 'reveal' | 'none';

export type BrnMenuCommand<Item> =
	| { readonly type: 'focus-item'; readonly item: Item; readonly scroll: BrnMenuFocusScroll }
	| { readonly type: 'items-unhighlighted'; readonly items: readonly Item[]; readonly cause: BrnUnhighlightCause }
	| { readonly type: 'focus-popup' }
	| { readonly type: 'filter'; readonly command: BrnMenuFilterCommand<Item> }
	| { readonly type: 'return-focus' }
	| { readonly type: 'write-input' }
	| { readonly type: 'read-items' }
	| { readonly type: 'await-items' }
	| { readonly type: 'await-render' }
	| { readonly type: 'await-input-return' }
	| { readonly type: 'reannounce-input' }
	| { readonly type: 'item-rested'; readonly item: Item }
	| { readonly type: 'item-abandoned'; readonly item: Item }
	| { readonly type: 'start-timer'; readonly timer: 'grace-rest'; readonly ms: BrnMs; readonly item: Item | null }
	| { readonly type: 'start-timer'; readonly timer: 'grace-idle'; readonly ms: BrnMs; readonly item: Item }
	| { readonly type: 'cancel-timer'; readonly timer: BrnMenuTimer };

export type BrnMenuTimer = 'grace-rest' | 'grace-idle';

export interface BrnMenuContext {
	readonly autoHighlight: BrnFilterContext['autoHighlight'];
	readonly highlightItemOnHover: boolean;
	readonly orientation: BrnMenuOrientation;
	readonly loop: BrnMenuLoop;
	readonly reannounce: BrnMenuReannounce;
	readonly popupFocus: BrnMenuPopupFocus;
	readonly skipDisabled: boolean;
	readonly disabled: boolean;
	readonly graceRestMs: BrnMs;
	readonly graceIdleMs: BrnMs;
	readonly graceRowReach: BrnPx;
}

export type BrnMenuFocusOffInput = 'popup-focused' | 'pointer-moved' | 'close-key' | 'list-key' | 'trigger-key';

export type BrnMenuPopupFocus = 'to-input' | 'stay';

export type BrnMenuReannounce = 'through-popup' | 'none';

export type BrnMenuLoop = 'wrap' | 'stop' | 'wrap-in-filter';

export type BrnMenuHoverTiming = 'immediate' | 'delayed';

export type BrnMenuPointerResult = 'free' | 'blocked' | 'deferred' | 'focus' | 'highlight';

export interface BrnMenuResult {
	readonly pointer: BrnMenuPointerResult;
	readonly key: BrnFilterKeyResult;
}

export interface BrnMenuStep<Item, Input = never> {
	readonly state: BrnMenuState<Item, Input>;
	readonly commands: readonly BrnMenuCommand<Item>[];
	readonly result: BrnMenuResult;
}

export type BrnMenuFocusCommand<Item> = Extract<BrnMenuCommand<Item>, { readonly type: 'focus-item' | 'focus-popup' }>;

/** A command a step sends besides its one focus. */
export type BrnMenuStepCommand<Item> = Exclude<BrnMenuCommand<Item>, { readonly type: 'focus-item' | 'focus-popup' }>;

export interface BrnMenuFocusAsk<Item> {
	readonly command: BrnMenuFocusCommand<Item>;
	readonly reason: BrnHighlightReason;
}

/**
 * What a step of a live menu decides. A step asks for at most one focus, so it cannot send two;
 * `nextBrnMenuState` turns the ask into the first command and into the focus request.
 */
export interface BrnMenuStepped<Item, Input = never> {
	readonly state: BrnMenuState<Item, Input>;
	readonly commands: readonly BrnMenuStepCommand<Item>[];
	readonly focus: BrnMenuFocusAsk<Item> | null;
	readonly result: BrnMenuResult;
}

export const BRN_MENU_FREE: BrnMenuResult = { pointer: 'free', key: BRN_FILTER_NO_KEY_RESULT };

export const BRN_MENU_BLOCKED: BrnMenuResult = { pointer: 'blocked', key: BRN_FILTER_NO_KEY_RESULT };

export const BRN_MENU_DEFERRED: BrnMenuResult = { pointer: 'deferred', key: BRN_FILTER_NO_KEY_RESULT };

export const BRN_MENU_FOCUS: BrnMenuResult = { pointer: 'focus', key: BRN_FILTER_NO_KEY_RESULT };

export const BRN_MENU_HIGHLIGHT: BrnMenuResult = { pointer: 'highlight', key: BRN_FILTER_NO_KEY_RESULT };

export function brnInitialMenuState<Item, Input = never>(
	focus: BrnMenuFocus<Item, Input> = brnMenuRovingFocus(),
): BrnMenuState<Item, Input> {
	return { kind: 'idle', focus, direction: 'ltr', pointer: null };
}

export function brnMenuBrowsing<Item, Input>(base: BrnMenuBase<Item, Input>): BrnMenuBrowsing<Item, Input> {
	return {
		kind: 'browsing',
		focus: base.focus,
		direction: base.direction,
		pointer: base.pointer,
		typeahead: BRN_TYPEAHEAD_IDLE,
		grace: { kind: 'none' },
		motion: { kind: 'unmoved' },
	};
}

export function brnMenuHighlighted<Item, Input>(state: BrnMenuState<Item, Input>): Item | null {
	return state.kind === 'destroyed' ? null : brnMenuFocusHighlighted(state.focus);
}

export function brnMenuHighlightReasonOf<Item, Input>(state: BrnMenuState<Item, Input>): BrnHighlightReason {
	return state.kind === 'destroyed' ? 'none' : brnMenuFocusReason(state.focus);
}

export function brnMenuHighlightMoved<Item, Input>(state: BrnMenuState<Item, Input>): boolean {
	return state.kind !== 'destroyed' && state.focus.kind === 'roving' && state.focus.highlightedBy === 'move';
}

export function brnMenuDirection<Item, Input>(state: BrnMenuState<Item, Input>): BrnTextDirection {
	return state.kind === 'destroyed' ? 'ltr' : state.direction;
}

export function brnMenuItems<Item, Input>(state: BrnMenuState<Item, Input>): readonly Item[] {
	return state.kind === 'destroyed' ? [] : brnMenuFocusItems(state.focus);
}

export function brnMenuPending<Item, Input>(state: BrnMenuState<Item, Input>): BrnMenuPending | null {
	return state.kind === 'opening' ? state.pending : null;
}

export function brnMenuGraceActive<Item, Input>(state: BrnMenuState<Item, Input>): boolean {
	return state.kind === 'browsing' && state.grace.kind !== 'none';
}

export function brnMenuIsTyping<Item, Input>(state: BrnMenuState<Item, Input>, at: number): boolean {
	return state.kind === 'browsing' && brnIsTyping(state.typeahead, at);
}
