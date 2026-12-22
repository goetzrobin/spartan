import type { Signal } from '@angular/core';
import type { BrnInitialFocus } from './brn-popover-api';

export interface BrnPopoverPopupRegistration {
	readonly id: Signal<string | undefined>;
	readonly instant: Signal<string | null>;
	readonly positionerClass: Signal<string>;
	readonly initialFocus: Signal<BrnInitialFocus | undefined> | null;
}

type BrnPopoverPopupPart =
	| { readonly kind: 'none' }
	| { readonly kind: 'registered'; readonly element: HTMLElement; readonly registration: BrnPopoverPopupRegistration };

export type BrnPopoverSurfaceParts =
	| { readonly kind: 'none' }
	| { readonly kind: 'anchored'; readonly positioner: HTMLElement; readonly popup: BrnPopoverPopupPart }
	| { readonly kind: 'surface'; readonly popup: BrnPopoverPopupPart };

export function surfacePopup(surface: BrnPopoverSurfaceParts): BrnPopoverPopupPart {
	switch (surface.kind) {
		case 'none': {
			return surface;
		}
		case 'anchored':
		case 'surface': {
			return surface.popup;
		}
	}
}

export function popupElement(popup: BrnPopoverPopupPart): HTMLElement | null {
	switch (popup.kind) {
		case 'none': {
			return null;
		}
		case 'registered': {
			return popup.element;
		}
	}
}

export function popupRegistration(popup: BrnPopoverPopupPart): BrnPopoverPopupRegistration | null {
	switch (popup.kind) {
		case 'none': {
			return null;
		}
		case 'registered': {
			return popup.registration;
		}
	}
}

export function surfacePositioner(surface: BrnPopoverSurfaceParts): HTMLElement | null {
	switch (surface.kind) {
		case 'none':
		case 'surface': {
			return null;
		}
		case 'anchored': {
			return surface.positioner;
		}
	}
}

export function withPopup(surface: BrnPopoverSurfaceParts, popup: BrnPopoverPopupPart): BrnPopoverSurfaceParts {
	switch (surface.kind) {
		case 'none':
		case 'surface': {
			return popup.kind === 'none' ? { kind: 'none' } : { kind: 'surface', popup };
		}
		case 'anchored': {
			return { kind: 'anchored', positioner: surface.positioner, popup };
		}
	}
}

export function withoutPositioner(surface: BrnPopoverSurfaceParts): BrnPopoverSurfaceParts {
	switch (surface.kind) {
		case 'none':
		case 'surface': {
			return surface;
		}
		case 'anchored': {
			return withPopup({ kind: 'none' }, surface.popup);
		}
	}
}
