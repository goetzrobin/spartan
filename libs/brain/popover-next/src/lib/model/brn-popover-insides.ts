import {
	type BrnRegistrations,
	type BrnRegistrationsStep,
	brnRegistered,
	nextBrnRegistrations,
} from '@spartan-ng/brain/core/pure';

export type BrnInsideDuring = 'press' | 'press-and-focus';

export interface BrnInside<Element> {
	readonly element: Element;
	readonly during: BrnInsideDuring;
}

export type BrnInsidesState<Element> = BrnRegistrations<BrnInside<Element>>;

export type BrnInsidesEvent<Element> =
	| { readonly type: 'inside-added'; readonly inside: BrnInside<Element> }
	| { readonly type: 'inside-removed'; readonly inside: BrnInside<Element> };

export type BrnInsidesOutsideEvent = never;

export function nextBrnInsides<Element>(
	state: BrnInsidesState<Element>,
	event: BrnInsidesEvent<Element>,
): BrnRegistrationsStep<BrnInside<Element>> {
	switch (event.type) {
		case 'inside-added': {
			return nextBrnRegistrations(state, { type: 'registered', item: event.inside });
		}
		case 'inside-removed': {
			return nextBrnRegistrations(state, { type: 'unregistered', item: event.inside });
		}
	}
}

export function brnInsidesDuring<Element>(
	state: BrnInsidesState<Element>,
	during: BrnInsideDuring,
): readonly Element[] {
	return brnRegistered(state).flatMap((inside) => (inside.during === during ? [inside.element] : []));
}
