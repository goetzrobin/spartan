export interface BrnNavigationMenuValueState {
	readonly kind: 'reported';
	readonly value: unknown;
}

export type BrnNavigationMenuValueEvent =
	| { readonly type: 'items-ready'; readonly value: unknown }
	| { readonly type: 'value-input'; readonly value: unknown }
	| { readonly type: 'shown'; readonly value: unknown };

export type BrnNavigationMenuValueCommand =
	{ readonly type: 'show'; readonly value: unknown } | { readonly type: 'emit-value'; readonly value: unknown };

export interface BrnNavigationMenuValueStep {
	readonly state: BrnNavigationMenuValueState;
	readonly commands: readonly BrnNavigationMenuValueCommand[];
}

export function initialBrnNavigationMenuValue(): BrnNavigationMenuValueState {
	return { kind: 'reported', value: null };
}

function reported(value: unknown, command: BrnNavigationMenuValueCommand | null): BrnNavigationMenuValueStep {
	return { state: { kind: 'reported', value }, commands: command === null ? [] : [command] };
}

export function nextBrnNavigationMenuValue(
	state: BrnNavigationMenuValueState,
	event: BrnNavigationMenuValueEvent,
): BrnNavigationMenuValueStep {
	switch (event.type) {
		case 'items-ready': {
			return reported(event.value, event.value === null ? null : { type: 'show', value: event.value });
		}
		case 'value-input': {
			if (Object.is(event.value, state.value)) return { state, commands: [] };
			return reported(event.value, { type: 'show', value: event.value });
		}
		case 'shown': {
			if (Object.is(event.value, state.value)) return { state, commands: [] };
			return reported(event.value, { type: 'emit-value', value: event.value });
		}
	}
}
