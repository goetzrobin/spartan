export interface BrnEnteringFocusState<Focus> {
	readonly waiting: readonly Focus[];
}

export type BrnEnteringFocusEvent<Focus> =
	| { readonly type: 'focus-asked'; readonly focus: Focus }
	| { readonly type: 'popup-rendered'; readonly focus: Focus }
	| { readonly type: 'popup-closed' };

export type BrnEnteringFocusOutsideEvent = never;

export type BrnEnteringFocusCommand<Focus> =
	{ readonly type: 'await-render'; readonly focus: Focus } | { readonly type: 'move-focus'; readonly focus: Focus };

export interface BrnEnteringFocusStep<Focus> {
	readonly state: BrnEnteringFocusState<Focus>;
	readonly commands: readonly BrnEnteringFocusCommand<Focus>[];
	readonly result: null;
}

export function nextBrnEnteringFocus<Focus>(
	state: BrnEnteringFocusState<Focus>,
	event: BrnEnteringFocusEvent<Focus>,
): BrnEnteringFocusStep<Focus> {
	switch (event.type) {
		case 'focus-asked': {
			const { focus } = event;
			return {
				state: { waiting: [...state.waiting, focus] },
				commands: [{ type: 'await-render', focus }],
				result: null,
			};
		}
		case 'popup-rendered': {
			const { focus } = event;
			if (!state.waiting.includes(focus)) return { state, commands: [], result: null };
			const waiting = state.waiting.filter((other) => other !== focus);
			return { state: { waiting }, commands: [{ type: 'move-focus', focus }], result: null };
		}
		case 'popup-closed': {
			return { state: state.waiting.length === 0 ? state : { waiting: [] }, commands: [], result: null };
		}
	}
}
