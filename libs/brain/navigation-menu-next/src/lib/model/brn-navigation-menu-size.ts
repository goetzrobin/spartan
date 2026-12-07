export type BrnNavigationMenuSizeState =
	{ readonly kind: 'unmeasured' } | { readonly kind: 'measured'; readonly width: number; readonly height: number };

export type BrnNavigationMenuSizeEvent =
	| { readonly type: 'viewport-measured'; readonly width: number; readonly height: number }
	| { readonly type: 'viewport-detached' };

export function initialBrnNavigationMenuSize(): BrnNavigationMenuSizeState {
	return { kind: 'unmeasured' };
}

function hasArea(width: number, height: number): boolean {
	return width > 0 && height > 0;
}

function fromUnmeasured(
	state: BrnNavigationMenuSizeState,
	event: BrnNavigationMenuSizeEvent,
): BrnNavigationMenuSizeState {
	switch (event.type) {
		case 'viewport-measured': {
			return hasArea(event.width, event.height)
				? { kind: 'measured', width: event.width, height: event.height }
				: state;
		}
		case 'viewport-detached': {
			return state;
		}
	}
}

function fromMeasured(
	state: Extract<BrnNavigationMenuSizeState, { kind: 'measured' }>,
	event: BrnNavigationMenuSizeEvent,
): BrnNavigationMenuSizeState {
	switch (event.type) {
		case 'viewport-measured': {
			if (!hasArea(event.width, event.height)) return state;
			if (event.width === state.width && event.height === state.height) return state;
			return { kind: 'measured', width: event.width, height: event.height };
		}
		case 'viewport-detached': {
			return { kind: 'unmeasured' };
		}
	}
}

export function nextBrnNavigationMenuSize(
	state: BrnNavigationMenuSizeState,
	event: BrnNavigationMenuSizeEvent,
): BrnNavigationMenuSizeState {
	switch (state.kind) {
		case 'unmeasured': {
			return fromUnmeasured(state, event);
		}
		case 'measured': {
			return fromMeasured(state, event);
		}
	}
}
