import { InjectionToken } from '@angular/core';
import { type BrnHighlightReason } from '@spartan-ng/brain/core';
import { type BrnSelectItemEquality, type BrnSelectItemToString, type BrnSelectItems } from './brn-select-labels';
import type { BrnSelectItemsMounted } from './model/brn-select-model';

export interface BrnSelectOptions {
	itemsMounted(): BrnSelectItemsMounted;
	autoComplete(): string | undefined;
	multiple(): boolean;
	highlightItemOnHover(): boolean;
	isItemEqualToValue(): BrnSelectItemEquality | undefined;
	itemToStringLabel(): BrnSelectItemToString | undefined;
	itemToStringValue(): BrnSelectItemToString | undefined;
	items(): BrnSelectItems | undefined;
	itemHighlighted(value: unknown, index: number, reason: BrnHighlightReason): void;
}

export const BRN_SELECT_OPTIONS = new InjectionToken<BrnSelectOptions>('BrnSelectOptions');
