import type { BrnHighlightReason, BrnModifierKey, BrnPointerType, BrnSequenceMove } from '@spartan-ng/brain/core';
import type { BrnFilterValueChangeReason } from '@spartan-ng/brain/filter-next';

export type BrnCommandKey = string;
export type BrnCommandSearchReason = BrnFilterValueChangeReason;
export type BrnCommandSelectReason = 'item-press' | 'enter-key';
export type BrnCommandChangeFn = (value: string) => void;
export type BrnCommandTouchFn = () => void;

export interface BrnCommandStop {
	readonly key: BrnCommandKey;
	readonly group: string | null;
	readonly disabled: boolean;
}

export interface BrnCommandKeyPress {
	readonly key: string;
	readonly modifiers: readonly BrnModifierKey[];
	readonly composing: boolean;
}

export interface BrnCommandEntry {
	readonly key: BrnCommandKey;
	readonly text: string | null;
}

export interface BrnCommandContext {
	readonly vimBindings: boolean;
	readonly stops: readonly BrnCommandStop[];
	readonly entries: readonly BrnCommandEntry[];
	readonly highlighted: BrnCommandKey | null;
}

export interface BrnCommandDisabled {
	readonly input: boolean;
	readonly form: boolean;
}

export interface BrnCommandForms {
	readonly change: BrnCommandChangeFn | null;
	readonly touch: BrnCommandTouchFn | null;
}

export type BrnCommandOrdering = 'settled' | 'pending';

export type BrnCommandState =
	| {
			readonly kind: 'live';
			readonly disabled: BrnCommandDisabled;
			readonly forms: BrnCommandForms;
			readonly boundValue: string | null;
			readonly ordering: BrnCommandOrdering;
	  }
	| { readonly kind: 'destroyed' };

export type BrnCommandLive = Extract<BrnCommandState, { readonly kind: 'live' }>;

export type BrnCommandEvent =
	| { readonly type: 'key-pressed'; readonly press: BrnCommandKeyPress }
	| { readonly type: 'item-pressed'; readonly key: BrnCommandKey }
	| { readonly type: 'item-hovered'; readonly key: BrnCommandKey; readonly pointerType: BrnPointerType }
	| { readonly type: 'item-registered'; readonly entry: BrnCommandEntry }
	| { readonly type: 'item-changed'; readonly entry: BrnCommandEntry }
	| { readonly type: 'value-input-changed'; readonly value: string | null }
	| { readonly type: 'search-proposed'; readonly value: string; readonly reason: BrnCommandSearchReason }
	| { readonly type: 'search-input-changed'; readonly value: string }
	| { readonly type: 'form-value-written'; readonly value: string }
	| { readonly type: 'disabled-input-changed'; readonly disabled: boolean }
	| { readonly type: 'form-disabled-changed'; readonly disabled: boolean }
	| { readonly type: 'form-change-registered'; readonly listener: BrnCommandChangeFn }
	| { readonly type: 'form-touch-registered'; readonly listener: BrnCommandTouchFn }
	| { readonly type: 'input-blurred' }
	| { readonly type: 'items-rendered' }
	| { readonly type: 'render-passed' }
	| { readonly type: 'destroyed' };

export type BrnCommandOutsideEvent = never;

export type BrnCommandCommand =
	| { readonly type: 'move-highlight'; readonly move: BrnSequenceMove }
	| { readonly type: 'highlight-item'; readonly key: BrnCommandKey; readonly reason: BrnHighlightReason }
	| { readonly type: 'hover-item'; readonly key: BrnCommandKey; readonly pointerType: BrnPointerType }
	| { readonly type: 'select-item'; readonly key: BrnCommandKey; readonly reason: BrnCommandSelectReason }
	| { readonly type: 'accept-search'; readonly value: string; readonly reason: BrnCommandSearchReason }
	| { readonly type: 'apply-search'; readonly value: string }
	| { readonly type: 'notify-form-change'; readonly listener: BrnCommandChangeFn; readonly value: string }
	| { readonly type: 'notify-form-touch'; readonly listener: BrnCommandTouchFn }
	| { readonly type: 'await-render' }
	| { readonly type: 'order-items' };

export interface BrnCommandResult {
	readonly preventDefault: boolean;
}

export interface BrnCommandStep {
	readonly state: BrnCommandState;
	readonly commands: readonly BrnCommandCommand[];
	readonly result: BrnCommandResult;
}

export const BRN_COMMAND_NO_FORMS: BrnCommandForms = { change: null, touch: null };

export function brnInitialCommandState(): BrnCommandState {
	return {
		kind: 'live',
		disabled: { input: false, form: false },
		forms: BRN_COMMAND_NO_FORMS,
		boundValue: null,
		ordering: 'settled',
	};
}

export function brnCommandDisabled(state: BrnCommandState): boolean {
	switch (state.kind) {
		case 'live': {
			return state.disabled.input || state.disabled.form;
		}
		case 'destroyed': {
			return true;
		}
	}
}
