import { InjectionToken, type Provider, type Signal, signal } from '@angular/core';

export type BrnTextDirection = 'ltr' | 'rtl';

export const BRN_TEXT_DIRECTION = new InjectionToken<Signal<BrnTextDirection>>('BrnTextDirection');

export function provideBrnTextDirection(direction: BrnTextDirection | Signal<BrnTextDirection>): Provider {
	return {
		provide: BRN_TEXT_DIRECTION,
		useValue: typeof direction === 'function' ? direction : signal(direction).asReadonly(),
	};
}
