import type { BrnDecision, BrnPointerType } from '@spartan-ng/brain/core';

export type BrnButtonPointer = 'away' | 'over' | 'pressed';

export type BrnButtonFocus = 'blurred' | 'focused' | 'focus-visible';

export type BrnButtonAvailability = 'enabled' | 'focusable-disabled' | 'disabled';

export type BrnButtonAnnouncedSource = 'none' | 'announced' | 'announced-and-styled';

export type BrnButtonAriaDisabledSourceKind = 'announced' | 'announced-and-styled';

export type BrnButtonSourceKind = 'disabled' | BrnButtonAriaDisabledSourceKind;

export interface BrnButtonSourceRegistration {
	readonly active: () => boolean;
	readonly kind: BrnButtonSourceKind;
}

export type BrnButtonState =
	| {
			readonly kind: 'live';
			readonly pending: boolean;
			readonly pointer: BrnButtonPointer;
			readonly focus: BrnButtonFocus;
			readonly href: boolean;
			readonly sources: readonly BrnButtonSourceRegistration[];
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
	| { readonly type: 'href-changed'; readonly href: boolean }
	| { readonly type: 'source-registered'; readonly source: BrnButtonSourceRegistration }
	| {
			readonly type: 'source-unregistered';
			readonly active: () => boolean;
			readonly kinds: readonly BrnButtonSourceKind[];
	  }
	| { readonly type: 'destroyed' };

export type BrnButtonOutsideEvent = never;

export type BrnButtonCommand = { readonly type: 'announce' };

export type BrnButtonDecision = BrnDecision;

export interface BrnButtonActiveSources {
	readonly disabled: boolean;
	readonly announced: boolean;
	readonly announcedAndStyled: boolean;
}

export interface BrnButtonContext {
	readonly availability: BrnButtonAvailability;
	readonly announcedSource: BrnButtonAnnouncedSource;
}

export interface BrnButtonStep {
	readonly state: BrnButtonState;
	readonly commands: readonly BrnButtonCommand[];
	readonly result: BrnButtonDecision;
}

export const BRN_BUTTON_INITIAL_STATE: BrnButtonLive = {
	kind: 'live',
	pending: false,
	pointer: 'away',
	focus: 'blurred',
	href: false,
	sources: [],
};
