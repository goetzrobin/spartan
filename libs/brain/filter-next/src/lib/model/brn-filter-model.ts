import type {
	BrnHighlightReason,
	BrnListAnchor,
	BrnListHighlight,
	BrnModifierKey,
	BrnOrientation,
	BrnPointerType,
	BrnSequenceMove,
	BrnTextCaret,
	BrnTextDirection,
} from '@spartan-ng/brain/core';

export type BrnFilterGroupKey = string;
export type BrnFilterValueChangeReason = 'input-change' | 'input-clear' | 'clear-press' | 'popup-close';
export type BrnFilterModality = 'keyboard' | 'pointer';
export type BrnFilterFocusSource = 'item' | 'elsewhere';
export type BrnFilterPointerExit = 'another-item' | 'outside';
export type BrnFilterKeyAction =
	'edit' | 'navigate' | 'enter-list' | 'submenu' | 'activate' | 'block' | 'close' | 'ignore';

export interface BrnFilterCollator {
	compare(a: string, b: string): number;
}

export type BrnFilterTest = (text: string, query: string, keywords: readonly string[]) => boolean;
export type BrnFilterNormalizeQuery = (value: string) => string;
export type BrnFilterHighlightFollows = 'position' | 'key';
export type BrnFilterScore = (text: string, query: string, keywords: readonly string[]) => number;

export type BrnFilterMatching =
	| { readonly kind: 'off' }
	| { readonly kind: 'test'; readonly test: BrnFilterTest }
	| { readonly kind: 'score'; readonly score: BrnFilterScore };

export interface BrnFilterEntry<Key> {
	readonly key: Key;
	readonly text: string | null;
	readonly keywords: readonly string[];
	readonly group: BrnFilterGroupKey | null;
	readonly disabled: boolean;
	readonly retained: boolean;
	readonly opensSubmenu: boolean;
}

export interface BrnFilterGroup {
	readonly key: BrnFilterGroupKey;
	readonly parent: BrnFilterGroupKey | null;
	readonly retained: boolean;
}

export type BrnFilterResult<Key> =
	| { readonly kind: 'unfiltered' }
	| { readonly kind: 'matched'; readonly keys: readonly Key[]; readonly sorted: boolean };

export type BrnFilterHighlight<Key> = BrnListHighlight<Key>;

export type BrnFilterAnchor<Key> = BrnListAnchor<Key>;

export interface BrnFilterKeyPress {
	readonly key: string;
	readonly modifiers: readonly BrnModifierKey[];
	readonly composing: boolean;
	readonly caret: BrnTextCaret;
}

export interface BrnFilterContext {
	readonly autoHighlight: boolean | 'always';
	readonly keepHighlight: boolean;
	readonly highlightItemOnHover: boolean;
	readonly loopFocus: boolean;
	readonly skipDisabled: boolean;
	readonly orientation: BrnOrientation;
	readonly direction: BrnTextDirection;
	readonly limit: number | null;
	readonly normalizeQuery: BrnFilterNormalizeQuery;
	readonly highlightFollows: BrnFilterHighlightFollows;
}

export interface BrnFilterList<Key> {
	readonly entries: readonly BrnFilterEntry<Key>[];
	readonly groups: readonly BrnFilterGroup[];
	readonly value: string;
	readonly matching: BrnFilterMatching;
	readonly result: BrnFilterResult<Key>;
}

export interface BrnFilterOpenFields<Key> extends BrnFilterList<Key> {
	readonly modality: BrnFilterModality;
	readonly inputFocusVisible: boolean;
	readonly anchor: BrnFilterAnchor<Key>;
	readonly highlight: BrnFilterHighlight<Key>;
}

export interface BrnFilterClosingFields<Key> extends BrnFilterList<Key> {
	readonly held: string;
	readonly highlight: BrnFilterHighlight<Key>;
}

export type BrnFilterState<Key> =
	| ({ readonly kind: 'closed' } & BrnFilterList<Key>)
	| ({ readonly kind: 'open' } & BrnFilterOpenFields<Key>)
	| ({ readonly kind: 'closing' } & BrnFilterClosingFields<Key>)
	| { readonly kind: 'destroyed' };

export type BrnFilterOpen<Key> = Extract<BrnFilterState<Key>, { readonly kind: 'open' }>;
export type BrnFilterLive<Key> = Exclude<BrnFilterState<Key>, { readonly kind: 'destroyed' }>;

export type BrnFilterEvent<Key> =
	| { readonly type: 'item-registered'; readonly entry: BrnFilterEntry<Key> }
	| { readonly type: 'item-changed'; readonly entry: BrnFilterEntry<Key> }
	| { readonly type: 'item-removed'; readonly key: Key }
	| { readonly type: 'items-ordered'; readonly keys: readonly Key[] }
	| {
			readonly type: 'items-input-changed';
			readonly entries: readonly BrnFilterEntry<Key>[];
			readonly groups: readonly BrnFilterGroup[];
	  }
	| { readonly type: 'group-registered'; readonly group: BrnFilterGroup }
	| { readonly type: 'group-removed'; readonly key: BrnFilterGroupKey }
	| { readonly type: 'matching-input-changed'; readonly matching: BrnFilterMatching }
	| { readonly type: 'value-changed'; readonly value: string }
	| { readonly type: 'change-accepted'; readonly value: string; readonly reason: BrnFilterValueChangeReason }
	| { readonly type: 'input-edited'; readonly value: string; readonly composing: boolean }
	| { readonly type: 'composition-ended'; readonly value: string }
	| { readonly type: 'key-pressed'; readonly press: BrnFilterKeyPress }
	| { readonly type: 'input-focused'; readonly from: BrnFilterFocusSource; readonly refocus: boolean }
	| { readonly type: 'input-blurred' }
	| { readonly type: 'input-pressed' }
	| { readonly type: 'input-hovered' }
	| { readonly type: 'list-pointed' }
	| {
			readonly type: 'item-hovered';
			readonly key: Key;
			readonly pointerType: BrnPointerType;
			readonly moved: boolean;
	  }
	| { readonly type: 'items-left'; readonly pointerType: BrnPointerType; readonly to: BrnFilterPointerExit }
	| { readonly type: 'clear-pressed' }
	| { readonly type: 'popup-opened'; readonly modality: BrnFilterModality; readonly anchor: BrnFilterAnchor<Key> }
	| { readonly type: 'popup-closed' }
	| { readonly type: 'popup-hidden' }
	| { readonly type: 'highlight-requested'; readonly key: Key | null; readonly reason: BrnHighlightReason }
	| { readonly type: 'move-requested'; readonly move: BrnSequenceMove }
	| { readonly type: 'destroyed' };

export type BrnFilterOutsideEvent<Key> = Extract<
	BrnFilterEvent<Key>,
	{
		readonly type:
			| 'item-registered'
			| 'item-changed'
			| 'item-removed'
			| 'items-ordered'
			| 'items-input-changed'
			| 'group-registered'
			| 'group-removed'
			| 'matching-input-changed'
			| 'value-changed'
			| 'change-accepted'
			| 'input-edited'
			| 'composition-ended'
			| 'key-pressed'
			| 'item-hovered'
			| 'items-left'
			| 'popup-opened'
			| 'popup-closed'
			| 'popup-hidden'
			| 'highlight-requested'
			| 'move-requested';
	}
>;

export type BrnFilterCommand<Key> =
	| { readonly type: 'propose-value'; readonly value: string; readonly reason: BrnFilterValueChangeReason }
	| {
			readonly type: 'report-highlight';
			readonly key: Key | null;
			readonly index: number;
			readonly reason: BrnHighlightReason;
	  }
	| { readonly type: 'scroll-into-view'; readonly key: Key }
	| { readonly type: 'focus-input' }
	| { readonly type: 'activate-item'; readonly key: Key }
	| { readonly type: 'release-item'; readonly key: Key };

export interface BrnFilterKeyResult {
	readonly action: BrnFilterKeyAction | null;
	readonly preventDefault: boolean;
	readonly stopPropagation: boolean;
}

export interface BrnFilterStep<Key> {
	readonly state: BrnFilterState<Key>;
	readonly commands: readonly BrnFilterCommand<Key>[];
	readonly result: BrnFilterKeyResult;
}

export function brnInitialFilterState<Key>(value: string, matching: BrnFilterMatching): BrnFilterState<Key> {
	return { kind: 'closed', entries: [], groups: [], value, matching, result: { kind: 'unfiltered' } };
}

export function brnInlineFilterState<Key>(value: string, matching: BrnFilterMatching): BrnFilterState<Key> {
	return {
		kind: 'open',
		entries: [],
		groups: [],
		value,
		matching,
		result: { kind: 'unfiltered' },
		modality: 'keyboard',
		inputFocusVisible: false,
		anchor: { kind: 'none' },
		highlight: { kind: 'none' },
	};
}
