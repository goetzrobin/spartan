import {
	type BrnFilterContext,
	type BrnMs,
	type BrnPressInput,
	type BrnPx,
	brnMs,
	brnPx,
} from '@spartan-ng/brain/core/pure';
import type { BrnMenuOrientation } from './brn-menu-navigation';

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

export type BrnMenuFocusOffInput =
	'popup-focused' | 'pointer-moved' | 'close-key' | 'list-key' | 'trigger-key' | 'parent-input-key';

export type BrnMenuKeyFrom = 'input' | 'list' | 'trigger';

export type BrnMenuPopupFocus = 'to-input' | 'stay';

export type BrnMenuReannounce = 'through-popup' | 'none';

export type BrnMenuLoop = 'wrap' | 'stop' | 'wrap-in-filter';

export function brnMenuLoop(loopFocus: boolean, filterAutoHighlight: boolean | 'always' | null): BrnMenuLoop {
	if (!loopFocus) return 'stop';
	return filterAutoHighlight === false ? 'wrap-in-filter' : 'wrap';
}

export function brnMenuPopupFocus(hasList: boolean, openedWith: BrnPressInput | null): BrnMenuPopupFocus {
	return hasList || (openedWith !== 'touch' && openedWith !== 'pen') ? 'to-input' : 'stay';
}

export const BRN_SAFE_POLYGON_REST_MS = brnMs(100);
export const BRN_SAFE_POLYGON_IDLE_MS = brnMs(150);
export const BRN_SAFE_POLYGON_ROW_REACH = brnPx(8);

export type BrnMenuSettings = Omit<BrnMenuContext, 'graceRestMs' | 'graceIdleMs' | 'graceRowReach'>;

export function brnMenuContext(settings: BrnMenuSettings): BrnMenuContext {
	return {
		...settings,
		graceRestMs: BRN_SAFE_POLYGON_REST_MS,
		graceIdleMs: BRN_SAFE_POLYGON_IDLE_MS,
		graceRowReach: BRN_SAFE_POLYGON_ROW_REACH,
	};
}
