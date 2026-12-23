import { InjectionToken } from '@angular/core';
import type { BrnComboboxMatching } from '@spartan-ng/brain/combobox-next';
import type { BrnHighlightReason, BrnListAutoHighlight } from '@spartan-ng/brain/core';
import type { BrnAutocompleteMode } from './model/brn-autocomplete-model';

export interface BrnAutocompleteOptions {
	mode(): BrnAutocompleteMode;
	autoHighlight(): BrnListAutoHighlight;
	highlightItemOnHover(): boolean;
	keepHighlight(): boolean;
	loopFocus(): boolean;
	skipDisabledItems(): boolean;
	jumpKeys(): boolean;
	openOnInputClick(): boolean;
	submitOnItemClick(): boolean;
	limit(): number | null;
	matching(): BrnComboboxMatching;
	itemToStringValue(): ((value: never) => string) | undefined;
	trigger(): HTMLElement | null;
	itemHighlighted(value: unknown, index: number, reason: BrnHighlightReason, event: Event | null): void;
}

export const BRN_AUTOCOMPLETE_OPTIONS = new InjectionToken<BrnAutocompleteOptions>('BrnAutocompleteOptions');
