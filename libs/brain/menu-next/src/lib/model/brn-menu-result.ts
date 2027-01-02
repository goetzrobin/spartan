import { BRN_FILTER_NO_KEY_RESULT, type BrnFilterKeyResult } from '@spartan-ng/brain/core/pure';

export type BrnMenuPointerResult = 'free' | 'blocked' | 'deferred' | 'focus' | 'highlight';

export interface BrnMenuResult {
	readonly pointer: BrnMenuPointerResult;
	readonly key: BrnFilterKeyResult;
}

export const BRN_MENU_FREE: BrnMenuResult = { pointer: 'free', key: BRN_FILTER_NO_KEY_RESULT };

export const BRN_MENU_BLOCKED: BrnMenuResult = { pointer: 'blocked', key: BRN_FILTER_NO_KEY_RESULT };

export const BRN_MENU_DEFERRED: BrnMenuResult = { pointer: 'deferred', key: BRN_FILTER_NO_KEY_RESULT };

export const BRN_MENU_FOCUS: BrnMenuResult = { pointer: 'focus', key: BRN_FILTER_NO_KEY_RESULT };

export const BRN_MENU_HIGHLIGHT: BrnMenuResult = { pointer: 'highlight', key: BRN_FILTER_NO_KEY_RESULT };
