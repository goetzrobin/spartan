import { InjectionToken } from '@angular/core';
import type { BrnHighlightReason } from '@spartan-ng/brain/core';
import type { BrnSelectItemEquality, BrnSelectItemToString } from '@spartan-ng/brain/select-next';
import type { BrnComboboxMatching } from './brn-combobox-matching';
import type { BrnComboboxItems } from './model/brn-combobox-items';
import type { BrnComboboxAutoHighlight, BrnComboboxChangeReason } from './model/brn-combobox-model';

export interface BrnComboboxInputValueChangeDetails {
	readonly value: string;
	readonly reason: BrnComboboxChangeReason;
	readonly event: Event | null;
}

export interface BrnComboboxOptions {
	multiple(): boolean;
	inputValue(): string | undefined;
	defaultInputValue(): string | undefined;
	autoHighlight(): BrnComboboxAutoHighlight;
	highlightItemOnHover(): boolean;
	keepHighlight(): boolean;
	loopFocus(): boolean;
	skipDisabledItems(): boolean;
	jumpKeys(): boolean;
	openOnInputClick(): boolean;
	limit(): number | null;
	matching(): BrnComboboxMatching;
	isItemEqualToValue(): BrnSelectItemEquality | undefined;
	itemToStringLabel(): BrnSelectItemToString | undefined;
	itemToStringValue(): BrnSelectItemToString | undefined;
	autoComplete(): string | undefined;
	hiddenInputFocusable(): boolean;
	chips(): readonly HTMLElement[];
	items(): BrnComboboxItems<unknown, unknown> | null;
	trigger(): HTMLElement | null;
	scroller(): Element | null;
	renameTriggers(): void;
	inputValueProposed(details: BrnComboboxInputValueChangeDetails): void;
	itemHighlighted(value: unknown, index: number, reason: BrnHighlightReason): void;
}

export const BRN_COMBOBOX_OPTIONS = new InjectionToken<BrnComboboxOptions>('BrnComboboxOptions');

export function brnComboboxEqualityOf(
	equal: BrnSelectItemEquality | undefined,
): (item: unknown, value: unknown) => boolean {
	return equal === undefined ? Object.is : (equal as (item: unknown, value: unknown) => boolean);
}
