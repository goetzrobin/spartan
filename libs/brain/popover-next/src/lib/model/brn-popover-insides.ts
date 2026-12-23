export type BrnInsideDuring = 'press' | 'press-and-focus';

export interface BrnInside<Element> {
	readonly element: Element;
	readonly during: BrnInsideDuring;
}

export type BrnInsidesState<Element> =
	| { readonly kind: 'none' }
	| { readonly kind: 'insides'; readonly insides: readonly [BrnInside<Element>, ...BrnInside<Element>[]] };

export type BrnInsidesEvent<Element> =
	| { readonly type: 'inside-added'; readonly inside: BrnInside<Element> }
	| { readonly type: 'inside-removed'; readonly inside: BrnInside<Element> };

export type BrnInsidesOutsideEvent = never;

export interface BrnInsidesStep<Element> {
	readonly state: BrnInsidesState<Element>;
	readonly commands: readonly never[];
	readonly result: null;
}

function registered<Element>(state: BrnInsidesState<Element>): readonly BrnInside<Element>[] {
	switch (state.kind) {
		case 'none': {
			return [];
		}
		case 'insides': {
			return state.insides;
		}
	}
}

function stateOf<Element>(insides: readonly BrnInside<Element>[]): BrnInsidesState<Element> {
	const [first, ...rest] = insides;
	return first === undefined ? { kind: 'none' } : { kind: 'insides', insides: [first, ...rest] };
}

export function nextBrnInsides<Element>(
	state: BrnInsidesState<Element>,
	event: BrnInsidesEvent<Element>,
): BrnInsidesStep<Element> {
	const insides = registered(state);
	switch (event.type) {
		case 'inside-added': {
			return { state: stateOf([...insides, event.inside]), commands: [], result: null };
		}
		case 'inside-removed': {
			return { state: stateOf(insides.filter((inside) => inside !== event.inside)), commands: [], result: null };
		}
	}
}

export function brnInsidesDuring<Element>(
	state: BrnInsidesState<Element>,
	during: BrnInsideDuring,
): readonly Element[] {
	return registered(state).flatMap((inside) => (inside.during === during ? [inside.element] : []));
}
