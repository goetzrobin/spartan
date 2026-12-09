import type { BrnPointerType } from '@spartan-ng/brain/core';

export type BrnButtonPointer = 'away' | 'over' | 'pressed';

export type BrnButtonFocus = 'blurred' | 'focused' | 'focus-visible';

export type BrnButtonAriaDisabledSourceKind = 'announced' | 'announced-and-styled';

export type BrnButtonSourceKind = 'disabled' | BrnButtonAriaDisabledSourceKind;

export interface BrnButtonSource {
	readonly active: () => boolean;
	readonly kind: BrnButtonSourceKind;
}

export type BrnButtonState =
	| {
			readonly kind: 'live';
			readonly pending: boolean;
			readonly pointer: BrnButtonPointer;
			readonly focus: BrnButtonFocus;
			readonly sources: readonly BrnButtonSource[];
	  }
	| { readonly kind: 'destroyed' };

export type BrnButtonLive = Extract<BrnButtonState, { readonly kind: 'live' }>;

export type BrnButtonEvent =
	| { readonly type: 'pending-changed'; readonly pending: boolean }
	| { readonly type: 'pointer-entered'; readonly pointerType: BrnPointerType }
	| { readonly type: 'pointer-left' }
	| { readonly type: 'pointer-pressed' }
	| { readonly type: 'pointer-released'; readonly pointerType: BrnPointerType }
	| { readonly type: 'focused'; readonly visible: boolean }
	| { readonly type: 'blurred' }
	| { readonly type: 'source-registered'; readonly source: BrnButtonSource }
	| {
			readonly type: 'source-unregistered';
			readonly active: () => boolean;
			readonly kinds: readonly BrnButtonSourceKind[];
	  }
	| { readonly type: 'destroyed' };

export type BrnButtonOutsideEvent = never;

export interface BrnButtonCommand {
	readonly type: 'announce';
}

export type BrnButtonDecision = 'accepted' | 'ignored';

export interface BrnButtonInputs {
	readonly disabled: boolean;
	readonly focusableWhenDisabled: boolean;
}

export interface BrnButtonStep {
	readonly state: BrnButtonState;
	readonly commands: readonly BrnButtonCommand[];
	readonly result: BrnButtonDecision;
}

export const BRN_BUTTON_INITIAL_STATE: BrnButtonState = {
	kind: 'live',
	pending: false,
	pointer: 'away',
	focus: 'blurred',
	sources: [],
};
