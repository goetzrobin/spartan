import type { BrnOverlayPressPolicy } from '../model/brn-overlay-press-policy';
import type { BrnEscapeDecision } from '../model/brn-popover-decision';
import type { BrnOutsideTarget } from '../model/brn-popover-model';

export interface BrnOutsidePress {
	target: EventTarget | null;
	control: HTMLElement | null;
	place: BrnOutsideTarget;
}

export interface BrnOverlayRegistration {
	elements: () => readonly Element[];
	backdrop?: () => Element | null;
	popup?: () => Element | null;
	opener: () => HTMLElement | null;
	origin: () => BrnOverlayOrigin | null;
	holdsFocus: () => boolean;
	kind: () => BrnOverlayKind;
	roots: () => readonly ShadowRoot[];
	takesOutsidePress: () => boolean;
	pressPolicy: () => BrnOverlayPressPolicy | null;
	watchesCloseRequests: () => boolean;
	onOutsidePress: (press: BrnOutsidePress, cause: Event) => void;
	onEscape: (cause: KeyboardEvent) => BrnEscapeOutcome;
	onFocusOut: (cause: FocusEvent) => void;
}

export type BrnEscapeOutcome = BrnEscapeDecision;

export type BrnOverlayKind = 'popup' | 'dialog';

export type BrnOriginPlace = 'page' | BrnOverlayKind;

export interface BrnOverlayOrigin {
	readonly opener: HTMLElement | null;
	readonly parent: BrnOverlayOrigin | null;
	readonly within: BrnOriginPlace;
}

export interface BrnOverlayMembership {
	readonly leave: () => void;
	readonly origin: BrnOverlayOrigin;
	readonly depth: () => number;
}

export interface BrnEscapeClaim {
	element: Element;
	handles: (event: KeyboardEvent) => boolean;
}
