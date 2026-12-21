import type { BrnModifierKey } from './modifier-key';
import type { BrnTextCaret } from './text-caret';

export type BrnFilterGroupKey = string;

export type BrnFilterKeyAction =
	'edit' | 'navigate' | 'enter-list' | 'submenu' | 'activate' | 'block' | 'close' | 'ignore';

export interface BrnFilterCollator {
	compare(a: string, b: string): number;
}

export type BrnFilterTest = (text: string, query: string, keywords: readonly string[]) => boolean;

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

export interface BrnFilterKeyPress {
	readonly key: string;
	readonly modifiers: readonly BrnModifierKey[];
	readonly composing: boolean;
	readonly caret: BrnTextCaret;
}
