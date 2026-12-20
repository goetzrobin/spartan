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

export type BrnToastCloseObservation =
	| { readonly kind: 'focus-elsewhere' }
	| { readonly kind: 'visible-focus' }
	| { readonly kind: 'pointer-focus-in-closing' }
	| { readonly kind: 'pointer-focus-in-other' };

export type BrnToastFocusEvent<Origin> =
	| { readonly type: 'entered-by-f6'; readonly origin: Origin }
	| { readonly type: 'focus-restored' }
	| { readonly type: 'no-candidate-left' }
	| { readonly type: 'viewport-pressed'; readonly focus: BrnToastPressFocus<Origin> }
	| {
			readonly type: 'close-observed';
			readonly observation: BrnToastCloseObservation;
			readonly closed: string | null;
			readonly candidates: readonly string[];
	  };

export type BrnToastFocusOutsideEvent = never;

export type BrnToastFocusCommand<Origin> =
	| { readonly type: 'focus-next'; readonly closed: string | null; readonly candidates: readonly string[] }
	| { readonly type: 'return-focus'; readonly origin: Origin }
	| { readonly type: 'restore-f6-origin'; readonly origin: Origin };

export interface BrnToastFocusStep<Origin> {
	readonly state: BrnToastFocusState<Origin>;
	readonly commands: readonly BrnToastFocusCommand<Origin>[];
}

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

function restoreF6Origin<Origin>(state: BrnToastFocusState<Origin>): BrnToastFocusStep<Origin> {
	switch (state.f6.kind) {
		case 'visiting': {
			return { state, commands: [{ type: 'restore-f6-origin', origin: state.f6.origin }] };
		}
		case 'none': {
			return { state, commands: [] };
		}
	}
}

function pointerClose<Origin>(state: BrnToastFocusState<Origin>): BrnToastFocusStep<Origin> {
	switch (state.pointer.kind) {
		case 'pressed': {
			return {
				state: BRN_TOAST_FOCUS_NONE,
				commands: [{ type: 'return-focus', origin: state.pointer.origin }],
			};
		}
		case 'none': {
			return restoreF6Origin(state);
		}
	}
}

function closed<Origin>(
	state: BrnToastFocusState<Origin>,
	event: Extract<BrnToastFocusEvent<Origin>, { readonly type: 'close-observed' }>,
): BrnToastFocusStep<Origin> {
	switch (event.observation.kind) {
		case 'focus-elsewhere':
		case 'pointer-focus-in-other': {
			return { state, commands: [] };
		}
		case 'visible-focus': {
			return { state, commands: [{ type: 'focus-next', closed: event.closed, candidates: event.candidates }] };
		}
		case 'pointer-focus-in-closing': {
			return pointerClose(state);
		}
	}
}

export function brnToastFocusUpdate<Origin>(
	state: BrnToastFocusState<Origin>,
	event: BrnToastFocusEvent<Origin>,
): BrnToastFocusStep<Origin> {
	switch (event.type) {
		case 'entered-by-f6': {
			return { state: { ...state, f6: { kind: 'visiting', origin: event.origin } }, commands: [] };
		}
		case 'focus-restored': {
			return { state: { ...state, f6: { kind: 'none' } }, commands: [] };
		}
		case 'no-candidate-left': {
			return restoreF6Origin(state);
		}
		case 'viewport-pressed': {
			return { state: { ...state, pointer: pressed(state.pointer, event.focus) }, commands: [] };
		}
		case 'close-observed': {
			return closed(state, event);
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
