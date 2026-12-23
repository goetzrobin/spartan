import type { BrnOverlayPressMoment, BrnOverlayPressPolicy } from '../model/brn-overlay-press-policy';
import type { BrnEscapeDecision } from '../model/brn-popover-decision';
import type { BrnNestedClosedBy, BrnNestedId } from '../model/brn-popover-leaving-model';
import type { BrnOutsideTarget } from '../model/brn-popover-outside-press';

export interface BrnOutsidePress {
	target: EventTarget | null;
	control: HTMLElement | null;
	place: BrnOutsideTarget;
}

export interface BrnOverlayNesting {
	id: BrnNestedId;
	area: () => Element | null;
	outerWaits: () => boolean;
	waitsFor: (nested: BrnNestedId) => boolean;
	closedBy: () => BrnNestedClosedBy;
	onNestedClosed: (nested: BrnNestedId, by: BrnNestedClosedBy) => void;
}

export interface BrnOverlayRegistration {
	elements: () => readonly Element[];
	pressOnly: () => readonly Element[];
	backdrop?: () => Element | null;
	popup?: () => Element | null;
	nesting?: () => BrnOverlayNesting;
	opener: () => HTMLElement | null;
	origin: () => BrnOverlayOrigin | null;
	holdsFocus: () => boolean;
	kind: () => BrnOverlayKind;
	roots: () => readonly ShadowRoot[];
	takesOutsidePress: () => boolean;
	pressPolicy: () => BrnOverlayPressPolicy | null;
	watchesCloseRequests: () => boolean;
	onOutsidePress: (press: BrnOutsidePress, cause: Event, moment: BrnOverlayPressMoment) => void;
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

export type BrnOriginWatch = { kind: 'none' } | { kind: 'following'; stop: () => void };

export type BrnTreePlace =
	| { kind: 'outside'; origin: BrnOverlayOrigin | null }
	| { kind: 'inside'; membership: BrnOverlayMembership; origin: BrnOriginWatch };
