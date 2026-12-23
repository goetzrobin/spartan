import {
	type BrnFilterCommand,
	type BrnFilterEvent,
	type BrnFilterMatching,
	type BrnFilterState,
	type BrnHighlightReason,
	brnFilterHighlightOfState,
	brnFilterHighlighted,
	brnInitialFilterState,
} from '@spartan-ng/brain/core/pure';

export type BrnMenuHighlightOrigin = 'none' | 'open' | 'move';

/** Focus the model asked for, and why, until an item reports a focus or a blur answers it. */
export interface BrnMenuFocusRequest<Item> {
	/** The item asked to take focus, or null when the popup was. */
	readonly item: Item | null;
	readonly reason: Exclude<BrnHighlightReason, 'none'>;
}

export type BrnMenuFilterRendering = 'settled' | 'pending';

export type BrnMenuInputFocus = 'settled' | 'returning';

/** Why the focus went into a submenu, or left it: `keyboard` when an arrow key or Escape moved it. */
export type BrnMenuSubmenuReason = Exclude<BrnHighlightReason, 'pointer'>;

/** What a submenu that closes does with the focus: it had none, a new highlight closed it, or something else did. */
export type BrnMenuSubmenuLeft = 'without-focus' | 'by-highlight' | 'otherwise';

/**
 * Whether a submenu has the focus: `awaited` once a key opened it, `inside` once the focus is seen there. Until the
 * focus is back nothing here is highlighted automatically, because a new highlight closes the submenu.
 */
export type BrnMenuSubmenuFocus<Item> =
	{ readonly kind: 'none' } | { readonly kind: 'awaited' | 'inside'; readonly item: Item };

/**
 * What the input shows: the query, or the text of an IME composition in progress. After a composition,
 * `composed` keeps the reported text until the next key, press, edit, clear or close, because some browsers
 * send that text again in an input event. An emptied query empties the text too. Another value from the app does
 * not change it: an app that rewrites the text may answer before that event.
 */
export type BrnMenuInputDraft =
	| { readonly kind: 'committed' }
	| { readonly kind: 'composing'; readonly text: string }
	| { readonly kind: 'composed'; readonly text: string };

export interface BrnMenuRovingFocus<Item> {
	readonly kind: 'roving';
	readonly items: readonly Item[];
	readonly highlighted: Item | null;
	readonly entry: Item | null;
	readonly highlightedBy: BrnMenuHighlightOrigin;
	/** The focus a step asked for, until an item reports a focus or a blur answers it. */
	readonly focusing: BrnMenuFocusRequest<Item> | null;
	/** Why `highlighted` last changed, recorded by the step that changed it. */
	readonly highlightReason: BrnHighlightReason;
}

export interface BrnMenuVirtualFocus<Item, Input> {
	readonly kind: 'virtual';
	readonly filter: BrnFilterState<Item>;
	/** The items the app hides: they exist, and no key, query or empty text counts them. */
	readonly hidden: readonly Item[];
	readonly input: Input | null;
	readonly draft: BrnMenuInputDraft;
	readonly rendering: BrnMenuFilterRendering;
	readonly inputFocus: BrnMenuInputFocus;
	readonly submenuFocus: BrnMenuSubmenuFocus<Item>;
}

export type BrnMenuFocus<Item, Input> = BrnMenuRovingFocus<Item> | BrnMenuVirtualFocus<Item, Input>;

export type BrnMenuFocusModel = BrnMenuFocus<unknown, unknown>['kind'];

export type BrnMenuFilterEvent<Item> = Exclude<
	BrnFilterEvent<Item>,
	{
		readonly type:
			'item-removed' | 'key-pressed' | 'input-focused' | 'popup-opened' | 'popup-closed' | 'popup-hidden' | 'destroyed';
	}
>;

export type BrnMenuFilterCommand<Item> = Extract<
	BrnFilterCommand<Item>,
	{ readonly type: 'propose-value' | 'scroll-into-view' }
>;

export function brnMenuRovingFocus<Item>(): BrnMenuRovingFocus<Item> {
	return {
		kind: 'roving',
		items: [],
		highlighted: null,
		entry: null,
		highlightedBy: 'none',
		focusing: null,
		highlightReason: 'none',
	};
}

export function brnMenuVirtualFocus<Item, Input>(matching: BrnFilterMatching): BrnMenuVirtualFocus<Item, Input> {
	return {
		kind: 'virtual',
		filter: brnInitialFilterState('', matching),
		hidden: [],
		input: null,
		draft: { kind: 'committed' },
		rendering: 'settled',
		inputFocus: 'settled',
		submenuFocus: { kind: 'none' },
	};
}

export function brnMenuFocusHighlighted<Item, Input>(focus: BrnMenuFocus<Item, Input>): Item | null {
	switch (focus.kind) {
		case 'roving': {
			return focus.highlighted;
		}
		case 'virtual': {
			return brnFilterHighlighted(focus.filter);
		}
	}
}

export function brnMenuFocusReason<Item, Input>(focus: BrnMenuFocus<Item, Input>): BrnHighlightReason {
	switch (focus.kind) {
		case 'roving': {
			return focus.highlightReason;
		}
		case 'virtual': {
			const highlight = brnFilterHighlightOfState(focus.filter);
			return highlight.kind === 'item' ? highlight.reason : 'none';
		}
	}
}

export function brnMenuFocusItems<Item, Input>(focus: BrnMenuFocus<Item, Input>): readonly Item[] {
	switch (focus.kind) {
		case 'roving': {
			return focus.items;
		}
		case 'virtual': {
			return focus.filter.kind === 'destroyed' ? [] : focus.filter.entries.map((entry) => entry.key);
		}
	}
}

/** The focus of a menu that opens or closes: no entry and no request, the highlight as it was. */
export function brnMenuFocusRestarted<Item, Input>(focus: BrnMenuFocus<Item, Input>): BrnMenuFocus<Item, Input> {
	switch (focus.kind) {
		case 'roving': {
			return { ...focus, entry: null, highlightedBy: 'none', focusing: null };
		}
		case 'virtual': {
			return focus;
		}
	}
}

export function brnMenuFocusEntered<Item, Input>(
	focus: BrnMenuFocus<Item, Input>,
	entry: Item | null,
): BrnMenuFocus<Item, Input> {
	switch (focus.kind) {
		case 'roving': {
			return { ...focus, entry };
		}
		case 'virtual': {
			return focus;
		}
	}
}

export function brnMenuFocusWithout<Item, Input>(
	focus: BrnMenuFocus<Item, Input>,
	item: Item,
): BrnMenuFocus<Item, Input> {
	switch (focus.kind) {
		case 'roving': {
			return {
				...focus,
				items: focus.items.filter((other) => other !== item),
				highlighted: focus.highlighted === item ? null : focus.highlighted,
				entry: focus.entry === item ? null : focus.entry,
			};
		}
		case 'virtual': {
			return focus;
		}
	}
}
