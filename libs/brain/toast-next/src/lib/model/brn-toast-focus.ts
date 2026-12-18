export type BrnToastFocusState<Origin> =
	{ readonly kind: 'none' } | { readonly kind: 'visiting'; readonly origin: Origin };

export type BrnToastFocusEvent<Origin> =
	{ readonly type: 'entered-by-f6'; readonly origin: Origin } | { readonly type: 'focus-left-viewport' };

export type BrnToastFocusOutsideEvent = never;

export const BRN_TOAST_FOCUS_NONE: BrnToastFocusState<never> = { kind: 'none' };

export function brnToastFocusUpdate<Origin>(
	_state: BrnToastFocusState<Origin>,
	event: BrnToastFocusEvent<Origin>,
): BrnToastFocusState<Origin> {
	switch (event.type) {
		case 'entered-by-f6': {
			return { kind: 'visiting', origin: event.origin };
		}
		case 'focus-left-viewport': {
			return BRN_TOAST_FOCUS_NONE;
		}
	}
}

export function brnToastFocusOrigin<Origin>(state: BrnToastFocusState<Origin>): Origin | null {
	switch (state.kind) {
		case 'none': {
			return null;
		}
		case 'visiting': {
			return state.origin;
		}
	}
}
