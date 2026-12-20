export type BrnMenuCheckState<Value> =
	{ readonly kind: 'default' } | { readonly kind: 'chosen'; readonly value: Value };

export type BrnMenuCheckEvent<Value> = { readonly type: 'chosen'; readonly value: Value };

export type BrnMenuCheckOutsideEvent = never;

export type BrnMenuCheckCommand = never;

export type BrnMenuCheckControl<Value> = { readonly kind: 'unset' } | { readonly kind: 'set'; readonly value: Value };

export interface BrnMenuCheckStep<Value> {
	readonly state: BrnMenuCheckState<Value>;
	readonly commands: readonly BrnMenuCheckCommand[];
	readonly result: null;
}

export function brnInitialMenuCheckState<Value>(): BrnMenuCheckState<Value> {
	return { kind: 'default' };
}

export function nextBrnMenuCheckState<Value>(
	state: BrnMenuCheckState<Value>,
	event: BrnMenuCheckEvent<Value>,
): BrnMenuCheckStep<Value> {
	const same = state.kind === 'chosen' && Object.is(state.value, event.value);
	return { state: same ? state : { kind: 'chosen', value: event.value }, commands: [], result: null };
}

export function brnMenuCheckValue<Value>(
	state: BrnMenuCheckState<Value>,
	control: BrnMenuCheckControl<Value>,
	fallback: Value,
): Value {
	switch (control.kind) {
		case 'set': {
			return control.value;
		}
		case 'unset': {
			switch (state.kind) {
				case 'default': {
					return fallback;
				}
				case 'chosen': {
					return state.value;
				}
			}
		}
	}
}
