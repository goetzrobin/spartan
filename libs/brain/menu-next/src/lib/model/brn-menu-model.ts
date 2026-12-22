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
import type { BrnMenuItemFocusability, BrnMenuMove } from './brn-menu-navigation';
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

export type BrnMenuHighlightOrigin = 'none' | 'open' | 'move';

export type BrnMenuPointerMotion<Item> =
	| { readonly kind: 'unmoved' }
	| { readonly kind: 'entry-deferred'; readonly item: Item }
	| { readonly kind: 'moved'; readonly over: Item | null };

/** Focus the model asked for, and why, until an item reports a focus or a blur answers it. */
export interface BrnMenuFocusRequest<Item> {
	/** The item asked to take focus, or null when the popup was. */
	readonly item: Item | null;
	readonly reason: Exclude<BrnHighlightReason, 'none'>;
}

export interface BrnMenuBase<Item> {
	readonly items: readonly Item[];
	readonly direction: BrnTextDirection;
	readonly highlighted: Item | null;
	readonly entry: Item | null;
	readonly highlightedBy: BrnMenuHighlightOrigin;
	/** The focus a step asked for, until an item reports a focus or a blur answers it. */
	readonly focusing: BrnMenuFocusRequest<Item> | null;
	/** Why `highlighted` last changed, recorded by the step that changed it. */
	readonly highlightReason: BrnHighlightReason;
	/** Where the pointer last moved over the open menu; a move to the same point is stationary. */
	readonly pointer: BrnPoint | null;
}

export type BrnMenuState<Item> =
	| ({ readonly kind: 'idle' } & BrnMenuBase<Item>)
	| ({ readonly kind: 'opening'; readonly pending: BrnMenuPending } & BrnMenuBase<Item>)
	| ({
			readonly kind: 'browsing';
			readonly typeahead: BrnTypeaheadState;
			readonly grace: BrnMenuGrace<Item>;
			readonly motion: BrnMenuPointerMotion<Item>;
	  } & BrnMenuBase<Item>)
	| { readonly kind: 'destroyed' };

export type BrnMenuLive<Item> = Exclude<BrnMenuState<Item>, { readonly kind: 'destroyed' }>;

export type BrnMenuBrowsing<Item> = Extract<BrnMenuState<Item>, { readonly kind: 'browsing' }>;

export type BrnMenuEvent<Item> =
	| { readonly type: 'item-registered'; readonly item: Item }
	| { readonly type: 'item-unregistered'; readonly item: Item }
	| { readonly type: 'opening'; readonly highlight: BrnMenuPending }
	| { readonly type: 'popup-mounted'; readonly direction: BrnTextDirection | null }
	| {
			readonly type: 'rendered';
			readonly open: boolean;
			/** Where focus is once the popup rendered: `inside` the popup, as after its `initialFocus`, or not. */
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
	| { readonly type: 'popup-unmounted' }
	| { readonly type: 'rest-elapsed'; readonly item: Item | null }
	| { readonly type: 'idle-elapsed' }
	| { readonly type: 'closed' }
	| { readonly type: 'destroyed' };

export type BrnMenuOutsideEvent = Extract<BrnMenuEvent<unknown>, { type: 'opening' | 'key-moved' }>;

export type BrnMenuFocusScroll = 'reveal' | 'none';

export type BrnMenuCommand<Item> =
	| { readonly type: 'focus-item'; readonly item: Item; readonly scroll: BrnMenuFocusScroll }
	| { readonly type: 'items-unhighlighted'; readonly items: readonly Item[]; readonly cause: BrnUnhighlightCause }
	| { readonly type: 'focus-popup' }
	| { readonly type: 'highlight-item'; readonly item: Item; readonly reason: BrnHighlightReason }
	| { readonly type: 'await-render' }
	| { readonly type: 'item-rested'; readonly item: Item }
	| { readonly type: 'item-abandoned'; readonly item: Item }
	| { readonly type: 'start-timer'; readonly timer: 'grace-rest'; readonly ms: BrnMs; readonly item: Item | null }
	| { readonly type: 'start-timer'; readonly timer: 'grace-idle'; readonly ms: BrnMs; readonly item: Item }
	| { readonly type: 'cancel-timer'; readonly timer: BrnMenuTimer };

export type BrnMenuTimer = 'grace-rest' | 'grace-idle';

/** `virtual`: a filter input keeps the focus and the filter highlights an item in its place. */
export type BrnMenuFocusModel = 'roving' | 'virtual';

export interface BrnMenuContext {
	readonly focusModel: BrnMenuFocusModel;
	readonly loopFocus: boolean;
	readonly skipDisabled: boolean;
	readonly disabled: boolean;
	readonly graceRestMs: BrnMs;
	readonly graceIdleMs: BrnMs;
	readonly graceRowReach: BrnPx;
}

export type BrnMenuHoverTiming = 'immediate' | 'delayed';

export type BrnMenuPointerResult = 'free' | 'blocked' | 'deferred' | 'focus' | 'highlight';

export interface BrnMenuResult {
	readonly pointer: BrnMenuPointerResult;
}

export interface BrnMenuStep<Item> {
	readonly state: BrnMenuState<Item>;
	readonly commands: readonly BrnMenuCommand<Item>[];
	readonly result: BrnMenuResult;
}

export type BrnMenuFocusCommand<Item> = Extract<BrnMenuCommand<Item>, { readonly type: 'focus-item' | 'focus-popup' }>;

export type BrnMenuVirtualHighlight<Item> = Extract<BrnMenuCommand<Item>, { readonly type: 'highlight-item' }>;

/** A command a step sends besides its one focus. */
export type BrnMenuStepCommand<Item> = Exclude<
	BrnMenuCommand<Item>,
	{ readonly type: 'focus-item' | 'focus-popup' | 'highlight-item' }
>;

/** The focus a step asks for, and why. */
export interface BrnMenuFocusAsk<Item> {
	readonly command: BrnMenuFocusCommand<Item>;
	readonly reason: BrnHighlightReason;
}

/**
 * What a step of a live menu decides. A step asks for at most one focus, so it cannot send two;
 * `nextBrnMenuState` turns the ask into the first command and into the focus request.
 */
export interface BrnMenuStepped<Item> {
	readonly state: BrnMenuState<Item>;
	readonly commands: readonly BrnMenuStepCommand<Item>[];
	readonly focus: BrnMenuFocusAsk<Item> | null;
	readonly result: BrnMenuResult;
}

export const BRN_MENU_FREE: BrnMenuResult = { pointer: 'free' };

export const BRN_MENU_BLOCKED: BrnMenuResult = { pointer: 'blocked' };

export const BRN_MENU_DEFERRED: BrnMenuResult = { pointer: 'deferred' };

export const BRN_MENU_FOCUS: BrnMenuResult = { pointer: 'focus' };

export const BRN_MENU_HIGHLIGHT: BrnMenuResult = { pointer: 'highlight' };

export function brnMenuHoverTiming(delay: BrnMs): BrnMenuHoverTiming {
	return delay > 0 ? 'delayed' : 'immediate';
}

export function brnInitialMenuState<Item>(): BrnMenuState<Item> {
	return {
		kind: 'idle',
		items: [],
		direction: 'ltr',
		highlighted: null,
		entry: null,
		highlightedBy: 'none',
		focusing: null,
		highlightReason: 'none',
		pointer: null,
	};
}

export function brnMenuBrowsing<Item>(base: BrnMenuBase<Item>): BrnMenuBrowsing<Item> {
	return {
		kind: 'browsing',
		items: base.items,
		direction: base.direction,
		highlighted: base.highlighted,
		entry: base.entry,
		highlightedBy: base.highlightedBy,
		focusing: base.focusing,
		highlightReason: base.highlightReason,
		pointer: base.pointer,
		typeahead: BRN_TYPEAHEAD_IDLE,
		grace: { kind: 'none' },
		motion: { kind: 'unmoved' },
	};
}

export function brnMenuHighlighted<Item>(state: BrnMenuState<Item>): Item | null {
	return state.kind === 'destroyed' ? null : state.highlighted;
}

export function brnMenuHighlightReasonOf<Item>(state: BrnMenuState<Item>): BrnHighlightReason {
	return state.kind === 'destroyed' ? 'none' : state.highlightReason;
}

export function brnMenuHighlightMoved<Item>(state: BrnMenuState<Item>): boolean {
	return state.kind !== 'destroyed' && state.highlightedBy === 'move';
}

export function brnMenuDirection<Item>(state: BrnMenuState<Item>): BrnTextDirection {
	return state.kind === 'destroyed' ? 'ltr' : state.direction;
}

export function brnMenuItems<Item>(state: BrnMenuState<Item>): readonly Item[] {
	return state.kind === 'destroyed' ? [] : state.items;
}

export function brnMenuPending<Item>(state: BrnMenuState<Item>): BrnMenuPending | null {
	return state.kind === 'opening' ? state.pending : null;
}

export function brnMenuGraceActive<Item>(state: BrnMenuState<Item>): boolean {
	return state.kind === 'browsing' && state.grace.kind !== 'none';
}

export function brnMenuIsTyping<Item>(state: BrnMenuState<Item>, at: number): boolean {
	return state.kind === 'browsing' && brnIsTyping(state.typeahead, at);
}
