export interface BrnOutsidePress {
	target: EventTarget | null;
	control: HTMLElement | null;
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
	onOutsidePress: (press: BrnOutsidePress) => void;
	onEscape: () => BrnEscapeOutcome;
	onFocusOut: () => void;
}

export type BrnEscapeOutcome = 'dismissed' | 'kept';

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
