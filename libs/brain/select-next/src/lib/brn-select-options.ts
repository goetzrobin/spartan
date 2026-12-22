import { InjectionToken } from '@angular/core';
import { type BrnHighlightReason, brnMs } from '@spartan-ng/brain/core';
import type { BrnSelectItemEquality, BrnSelectItemToString, BrnSelectItems } from './brn-select-labels';
import type { BrnSelectItemsMounted } from './model/brn-select-model';

export interface BrnSelectOptions {
	itemsMounted(): BrnSelectItemsMounted;
	autoComplete(): string | undefined;
	hiddenInputFocusable(): boolean;
	multiple(): boolean;
	highlightItemOnHover(): boolean;
	alignItemWithTrigger(): boolean;
	isItemEqualToValue(): BrnSelectItemEquality | undefined;
	itemToStringLabel(): BrnSelectItemToString | undefined;
	itemToStringValue(): BrnSelectItemToString | undefined;
	items(): BrnSelectItems | undefined;
	itemHighlighted(value: unknown, index: number, reason: BrnHighlightReason): void;
}

export const BRN_SELECT_TYPEAHEAD_RESET_MS = brnMs(750);

export const BRN_SELECT_OPTIONS = new InjectionToken<BrnSelectOptions>('BrnSelectOptions');
