import { InjectionToken, type Signal } from '@angular/core';
import type { BrnSelectIndicatorState } from './model/brn-select-indicator-model';

export interface BrnSelectItemIndicatorListener {
	displayChanged(): void;
}

export interface BrnSelectItemIndicatorPresenceRef {
	readonly state: Signal<BrnSelectIndicatorState>;
}

export const BRN_SELECT_ITEM_INDICATOR_LISTENER = new InjectionToken<BrnSelectItemIndicatorListener>(
	'BrnSelectItemIndicatorListener',
);

export const BRN_SELECT_ITEM_INDICATOR_PRESENCE = new InjectionToken<BrnSelectItemIndicatorPresenceRef>(
	'BrnSelectItemIndicatorPresence',
);
