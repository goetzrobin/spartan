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
	| { readonly type: 'frame-ended'; readonly by: Owner }
	| { readonly type: 'frame-refused'; readonly by: Owner };

export type BrnOwedFocusOutsideEvent = never;

export type BrnOwedFocusCommand<Owner, Focus> =
	| { readonly type: 'await-frame'; readonly by: Owner }
	| { readonly type: 'cancel-frame'; readonly by: Owner }
	| { readonly type: 'move-focus'; readonly focus: Focus };

export interface BrnOwedFocusStep<Owner, Focus> {
	readonly state: BrnOwedFocusState<Owner, Focus>;
	readonly commands: readonly BrnOwedFocusCommand<Owner, Focus>[];
	readonly result: null;
}

export function brnOwedFocusFrameEnded<Owner>(
	by: Owner,
	outcome: BrnTimeOutcomes['after-frame'],
): BrnOwedFocusEvent<Owner, never> {
	switch (outcome) {
		case 'completed': {
			return { type: 'frame-ended', by };
		}
		case 'refused': {
			return { type: 'frame-refused', by };
		}
	}
}

export function nextBrnOwedFocus<Owner, Focus>(
	state: BrnOwedFocusState<Owner, Focus>,
	event: BrnOwedFocusEvent<Owner, Focus>,
): BrnOwedFocusStep<Owner, Focus> {
	const { by } = event;
	const mine = state.owed.filter((each) => each.by === by);
	const others = state.owed.filter((each) => each.by !== by);
	const cancelled = mine.map(() => ({ type: 'cancel-frame', by }) as const);
	switch (event.type) {
		case 'focus-owed': {
			const owed = [...others, { by, focus: event.focus }];
			return { state: { owed }, commands: [...cancelled, { type: 'await-frame', by }], result: null };
		}
		case 'focus-withdrawn': {
			return { state: mine.length === 0 ? state : { owed: others }, commands: cancelled, result: null };
		}
		case 'frame-ended':
		case 'frame-refused': {
			const commands = mine.map(({ focus }) => ({ type: 'move-focus', focus }) as const);
			return { state: mine.length === 0 ? state : { owed: others }, commands, result: null };
		}
	}
}
