export type BrnNavigationMenuValueState =
	{ readonly kind: 'reported'; readonly value: unknown } | { readonly kind: 'requested'; readonly value: unknown };

export type BrnNavigationMenuValueEvent =
	| { readonly type: 'items-ready'; readonly value: unknown; readonly defaultValue: unknown }
	| { readonly type: 'value-input'; readonly value: unknown }
	| { readonly type: 'shown'; readonly value: unknown }
	| { readonly type: 'show-settled'; readonly value: unknown; readonly shown: unknown }
	| { readonly type: 'show-unmatched'; readonly value: unknown; readonly shown: unknown };

export type BrnNavigationMenuValueCommand =
	{ readonly type: 'show'; readonly value: unknown } | { readonly type: 'emit-value'; readonly value: unknown };

export interface BrnNavigationMenuValueContext {
	readonly controlled: boolean;
}

export interface BrnNavigationMenuValueStep {
	readonly state: BrnNavigationMenuValueState;
	readonly commands: readonly BrnNavigationMenuValueCommand[];
}

export function initialBrnNavigationMenuValue(): BrnNavigationMenuValueState {
	return { kind: 'reported', value: null };
}

function stay(state: BrnNavigationMenuValueState): BrnNavigationMenuValueStep {
	return { state, commands: [] };
}

function reported(value: unknown, emit: boolean): BrnNavigationMenuValueStep {
	return { state: { kind: 'reported', value }, commands: emit ? [{ type: 'emit-value', value }] : [] };
}

function requested(value: unknown): BrnNavigationMenuValueStep {
	return { state: { kind: 'requested', value }, commands: [{ type: 'show', value }] };
}

function itemsReady(
	value: unknown,
	defaultValue: unknown,
	context: BrnNavigationMenuValueContext,
): BrnNavigationMenuValueStep {
	const initial = context.controlled ? value : defaultValue;
	return initial === null ? reported(null, false) : requested(initial);
}

function fromReported(
	state: BrnNavigationMenuValueState,
	event: BrnNavigationMenuValueEvent,
	context: BrnNavigationMenuValueContext,
): BrnNavigationMenuValueStep {
	switch (event.type) {
		case 'items-ready': {
			return itemsReady(event.value, event.defaultValue, context);
		}
		case 'value-input': {
			return Object.is(event.value, state.value) ? stay(state) : requested(event.value);
		}
		case 'shown': {
			return Object.is(event.value, state.value) ? stay(state) : reported(event.value, true);
		}
		case 'show-settled': {
			return stay(state);
		}
		case 'show-unmatched': {
			return stay(state);
		}
	}
}

function fromRequested(
	state: BrnNavigationMenuValueState,
	event: BrnNavigationMenuValueEvent,
	context: BrnNavigationMenuValueContext,
): BrnNavigationMenuValueStep {
	switch (event.type) {
		case 'items-ready': {
			return itemsReady(event.value, event.defaultValue, context);
		}
		case 'value-input': {
			return Object.is(event.value, state.value) ? stay(state) : requested(event.value);
		}
		case 'shown': {
			return reported(event.value, !Object.is(event.value, state.value));
		}
		case 'show-settled': {
			return Object.is(event.value, state.value) ? reported(event.shown, false) : stay(state);
		}
		case 'show-unmatched': {
			return Object.is(event.value, state.value) ? reported(event.shown, false) : stay(state);
		}
	}
}

export function nextBrnNavigationMenuValue(
	state: BrnNavigationMenuValueState,
	event: BrnNavigationMenuValueEvent,
	context: BrnNavigationMenuValueContext,
): BrnNavigationMenuValueStep {
	switch (state.kind) {
		case 'reported': {
			return fromReported(state, event, context);
		}
		case 'requested': {
			return fromRequested(state, event, context);
		}
	}
}
