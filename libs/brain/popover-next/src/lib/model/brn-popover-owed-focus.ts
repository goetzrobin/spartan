import type { BrnTimeOutcomes } from '@spartan-ng/brain/core';

export interface BrnOwedFocus<Owner, Focus> {
	readonly by: Owner;
	readonly focus: Focus;
}

export interface BrnOwedFocusState<Owner, Focus> {
	readonly owed: readonly BrnOwedFocus<Owner, Focus>[];
}

export type BrnOwedFocusEvent<Owner, Focus> =
	| { readonly type: 'focus-owed'; readonly by: Owner; readonly focus: Focus }
	| { readonly type: 'focus-withdrawn'; readonly by: Owner }
	| { readonly type: 'focus-moved' }
	| { readonly type: 'frame-ended' }
	| { readonly type: 'frame-refused' };

export type BrnOwedFocusOutsideEvent = never;

export type BrnOwedFocusCommand<Owner, Focus> =
	| { readonly type: 'await-frame' }
	| { readonly type: 'cancel-frame' }
	| { readonly type: 'move-focus'; readonly by: Owner; readonly focus: Focus };

export interface BrnOwedFocusStep<Owner, Focus> {
	readonly state: BrnOwedFocusState<Owner, Focus>;
	readonly commands: readonly BrnOwedFocusCommand<Owner, Focus>[];
	readonly result: null;
}

const AWAIT_FRAME = { type: 'await-frame' } as const;
const CANCEL_FRAME = { type: 'cancel-frame' } as const;

export function brnOwedFocusFrameEnded(outcome: BrnTimeOutcomes['after-frame']): BrnOwedFocusEvent<never, never> {
	switch (outcome) {
		case 'completed': {
			return { type: 'frame-ended' };
		}
		case 'refused': {
			return { type: 'frame-refused' };
		}
	}
}

function left<Owner, Focus>(
	state: BrnOwedFocusState<Owner, Focus>,
	owed: readonly BrnOwedFocus<Owner, Focus>[],
): BrnOwedFocusStep<Owner, Focus> {
	if (owed.length === state.owed.length) return { state, commands: [], result: null };
	return { state: { owed }, commands: owed.length === 0 ? [CANCEL_FRAME] : [], result: null };
}

export function nextBrnOwedFocus<Owner, Focus>(
	state: BrnOwedFocusState<Owner, Focus>,
	event: BrnOwedFocusEvent<Owner, Focus>,
): BrnOwedFocusStep<Owner, Focus> {
	switch (event.type) {
		case 'focus-owed': {
			const others = state.owed.filter((each) => each.by !== event.by);
			const waiting = state.owed.length === 0 ? [] : [CANCEL_FRAME];
			return {
				state: { owed: [...others, { by: event.by, focus: event.focus }] },
				commands: [...waiting, AWAIT_FRAME],
				result: null,
			};
		}
		case 'focus-withdrawn': {
			return left(
				state,
				state.owed.filter((each) => each.by !== event.by),
			);
		}
		case 'focus-moved': {
			return left(state, []);
		}
		case 'frame-ended':
		case 'frame-refused': {
			const commands = state.owed.map(({ by, focus }) => ({ type: 'move-focus', by, focus }) as const);
			return { state: state.owed.length === 0 ? state : { owed: [] }, commands, result: null };
		}
	}
}
