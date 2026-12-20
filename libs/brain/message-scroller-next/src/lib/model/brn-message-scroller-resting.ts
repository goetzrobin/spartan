import type { BrnMessageScrollerAfter, BrnMessageScrollerSettings } from './brn-message-scroller-model';

export function brnMessageScrollerAfter(settings: BrnMessageScrollerSettings): BrnMessageScrollerAfter {
	return settings.autoScroll ? 'follow' : 'rest';
}

export function brnMessageScrollerRestingMode(
	settings: BrnMessageScrollerSettings,
): { readonly kind: 'following-bottom' } | { readonly kind: 'free-scrolling' } {
	return { kind: settings.autoScroll ? 'following-bottom' : 'free-scrolling' };
}
