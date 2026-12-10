export type BrnNavigationMenuFocusState<P> =
	{ readonly kind: 'outside' } | { readonly kind: 'inside'; readonly panel: P };

export type BrnNavigationMenuFocusEvent<P> =
	| { readonly type: 'focus-entered'; readonly panel: P }
	| { readonly type: 'focus-left'; readonly panel: P }
	| { readonly type: 'panel-removed'; readonly panel: P };

export function initialBrnNavigationMenuFocus<P>(): BrnNavigationMenuFocusState<P> {
	return { kind: 'outside' };
}

function fromOutside<P>(
	state: Extract<BrnNavigationMenuFocusState<P>, { kind: 'outside' }>,
	event: BrnNavigationMenuFocusEvent<P>,
): BrnNavigationMenuFocusState<P> {
	switch (event.type) {
		case 'focus-entered': {
			return { kind: 'inside', panel: event.panel };
		}
		case 'focus-left':
		case 'panel-removed': {
			return state;
		}
	}
}

function fromInside<P>(
	state: Extract<BrnNavigationMenuFocusState<P>, { kind: 'inside' }>,
	event: BrnNavigationMenuFocusEvent<P>,
): BrnNavigationMenuFocusState<P> {
	switch (event.type) {
		case 'focus-entered': {
			return event.panel === state.panel ? state : { kind: 'inside', panel: event.panel };
		}
		case 'focus-left':
		case 'panel-removed': {
			return state.panel === event.panel ? initialBrnNavigationMenuFocus<P>() : state;
		}
	}
}

export function nextBrnNavigationMenuFocus<P>(
	state: BrnNavigationMenuFocusState<P>,
	event: BrnNavigationMenuFocusEvent<P>,
): BrnNavigationMenuFocusState<P> {
	switch (state.kind) {
		case 'outside': {
			return fromOutside(state, event);
		}
		case 'inside': {
			return fromInside(state, event);
		}
	}
}

export function brnNavigationMenuFocusInside<P>(state: BrnNavigationMenuFocusState<P>, panel: P): boolean {
	switch (state.kind) {
		case 'outside': {
			return false;
		}
		case 'inside': {
			return state.panel === panel;
		}
	}
}
