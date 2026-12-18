import { computed, InjectionToken, type Provider, type Signal } from '@angular/core';
import type { BrnTextDirection } from '@spartan-ng/brain/core/pure';

export const BRN_TEXT_DIRECTION = new InjectionToken<Signal<BrnTextDirection>>('BrnTextDirection');

export function provideBrnTextDirection(direction: BrnTextDirection | Signal<BrnTextDirection>): Provider {
	return {
		provide: BRN_TEXT_DIRECTION,
		useValue: typeof direction === 'function' ? direction : computed(() => direction),
	};
}

export function brnTextDirectionOf(element: Element): BrnTextDirection {
	const view = element.ownerDocument.defaultView;
	if (view === null || typeof view.getComputedStyle !== 'function') return 'ltr';
	return view.getComputedStyle(element).direction === 'rtl' ? 'rtl' : 'ltr';
}
