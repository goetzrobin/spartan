export type BrnToastF6Origin<Origin> =
	{ readonly kind: 'none' } | { readonly kind: 'visiting'; readonly origin: Origin };

export type BrnToastPointerOrigin<Origin> =
	{ readonly kind: 'none' } | { readonly kind: 'pressed'; readonly origin: Origin };

export interface BrnToastFocusState<Origin> {
	readonly f6: BrnToastF6Origin<Origin>;
	readonly pointer: BrnToastPointerOrigin<Origin>;
}

export type BrnToastPressFocus<Origin> =
	| { readonly kind: 'outside'; readonly origin: Origin }
	| { readonly kind: 'nowhere' }
	| { readonly kind: 'inside-visible' }
	| { readonly kind: 'inside-pointer' };

export type BrnToastFocusEvent<Origin> =
	| { readonly type: 'entered-by-f6'; readonly origin: Origin }
	| { readonly type: 'focus-restored' }
	| { readonly type: 'viewport-pressed'; readonly focus: BrnToastPressFocus<Origin> }
	| { readonly type: 'pointer-origin-taken' };

export type BrnToastFocusOutsideEvent = never;

export const BRN_TOAST_FOCUS_NONE: BrnToastFocusState<never> = { f6: { kind: 'none' }, pointer: { kind: 'none' } };

function pressed<Origin>(
	pointer: BrnToastPointerOrigin<Origin>,
	focus: BrnToastPressFocus<Origin>,
): BrnToastPointerOrigin<Origin> {
	switch (focus.kind) {
		case 'outside': {
			return { kind: 'pressed', origin: focus.origin };
		}
		case 'nowhere':
		case 'inside-visible': {
			return { kind: 'none' };
		}
		case 'inside-pointer': {
			return pointer;
		}
	}
}

export function brnToastFocusUpdate<Origin>(
	state: BrnToastFocusState<Origin>,
	event: BrnToastFocusEvent<Origin>,
): BrnToastFocusState<Origin> {
	switch (event.type) {
		case 'entered-by-f6': {
			return { ...state, f6: { kind: 'visiting', origin: event.origin } };
		}
		case 'focus-restored': {
			return { ...state, f6: { kind: 'none' } };
		}
		case 'viewport-pressed': {
			return { ...state, pointer: pressed(state.pointer, event.focus) };
		}
		case 'pointer-origin-taken': {
			return { ...state, pointer: { kind: 'none' } };
		}
	}
}

export function brnToastFocusOrigin<Origin>(state: BrnToastFocusState<Origin>): Origin | null {
	switch (state.f6.kind) {
		case 'none': {
			return null;
		}
		case 'visiting': {
			return state.f6.origin;
		}
	}
}

export function brnToastPointerOrigin<Origin>(state: BrnToastFocusState<Origin>): Origin | null {
	switch (state.pointer.kind) {
		case 'none': {
			return null;
		}
		case 'pressed': {
			return state.pointer.origin;
		}
	}
}

export type BrnToastCloseObservation =
	| { readonly kind: 'focus-elsewhere' }
	| { readonly kind: 'visible-focus' }
	| { readonly kind: 'pointer-focus-in-closing' }
	| { readonly kind: 'pointer-focus-in-other' };

export type BrnToastCloseFocusTarget<Origin> =
	| { readonly kind: 'stay' }
	| { readonly kind: 'next-toast' }
	| { readonly kind: 'pointer-origin'; readonly origin: Origin }
	| { readonly kind: 'f6-origin' };

export function brnToastCloseFocusTarget<Origin>(
	state: BrnToastFocusState<Origin>,
	observation: BrnToastCloseObservation,
): BrnToastCloseFocusTarget<Origin> {
	switch (observation.kind) {
		case 'focus-elsewhere':
		case 'pointer-focus-in-other': {
			return { kind: 'stay' };
		}
		case 'visible-focus': {
			return { kind: 'next-toast' };
		}
		case 'pointer-focus-in-closing': {
			switch (state.pointer.kind) {
				case 'none': {
					return { kind: 'f6-origin' };
				}
				case 'pressed': {
					return { kind: 'pointer-origin', origin: state.pointer.origin };
				}
			}
		}
	}
}
