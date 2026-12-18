import type { BrnOrientation } from '@spartan-ng/brain/core';
import type {
	BrnScrollAreaCommand,
	BrnScrollAreaContext,
	BrnScrollAreaLive,
	BrnScrollAreaPosition,
	BrnScrollAreaScrollEndWait,
	BrnScrollAreaScrollingWait,
	BrnScrollAreaWait,
} from './brn-scroll-area-model';
import { brnScrollAreaSourceRested } from './brn-scroll-area-source';

export interface BrnScrollAreaLiveStep<Part, Source> {
	readonly state: BrnScrollAreaLive<Part>;
	readonly commands: readonly BrnScrollAreaCommand<Part, Source>[];
}

export function brnScrollAreaUnchanged<Part, Source>(
	state: BrnScrollAreaLive<Part>,
): BrnScrollAreaLiveStep<Part, Source> {
	return { state, commands: [] };
}

function cancelled<Part, Source>(wait: BrnScrollAreaWait<Part> | null): readonly BrnScrollAreaCommand<Part, Source>[] {
	return wait === null ? [] : [{ type: 'cancel-timer', wait }];
}

export function brnScrollAreaStartScrolling<Part, Source>(
	step: BrnScrollAreaLiveStep<Part, Source>,
	orientation: BrnOrientation,
	context: BrnScrollAreaContext,
): BrnScrollAreaLiveStep<Part, Source> {
	const timer = step.state.timers + 1;
	const current = step.state.activity[orientation];
	const wait: BrnScrollAreaScrollingWait = { kind: 'scrolling', orientation, timer };
	const activity = { ...step.state.activity, [orientation]: { kind: 'scrolling', wait } };
	return {
		state: { ...step.state, timers: timer, activity },
		commands: [
			...step.commands,
			...cancelled<Part, Source>(current.kind === 'scrolling' ? current.wait : null),
			{ type: 'start-timer', wait, delay: context.scrollTimeout },
		],
	};
}

export function brnScrollAreaPositionReached<Part, Source>(
	step: BrnScrollAreaLiveStep<Part, Source>,
	position: BrnScrollAreaPosition,
	context: BrnScrollAreaContext,
): BrnScrollAreaLiveStep<Part, Source> {
	const before = step.state.position;
	const moved: BrnScrollAreaLiveStep<Part, Source> = { state: { ...step.state, position }, commands: step.commands };
	const vertical = position.y === before.y ? moved : brnScrollAreaStartScrolling(moved, 'vertical', context);
	return position.x === before.x ? vertical : brnScrollAreaStartScrolling(vertical, 'horizontal', context);
}

export function brnScrollAreaStopScrolling<Part, Source>(
	state: BrnScrollAreaLive<Part>,
	orientation: BrnOrientation,
): BrnScrollAreaLiveStep<Part, Source> {
	const current = state.activity[orientation];
	if (current.kind === 'still') return brnScrollAreaUnchanged(state);
	return {
		state: { ...state, activity: { ...state.activity, [orientation]: { kind: 'still' } } },
		commands: cancelled<Part, Source>(current.wait),
	};
}

export function brnScrollAreaWaitEnded<Part, Source>(
	state: BrnScrollAreaLive<Part>,
	wait: BrnScrollAreaWait<Part>,
): BrnScrollAreaLiveStep<Part, Source> {
	switch (wait.kind) {
		case 'scrolling': {
			const current = state.activity[wait.orientation];
			if (current.kind !== 'scrolling' || current.wait.timer !== wait.timer) return brnScrollAreaUnchanged(state);
			return {
				state: { ...state, activity: { ...state.activity, [wait.orientation]: { kind: 'still' } } },
				commands: [],
			};
		}
		case 'scroll-end': {
			if (state.scrollEnd.kind !== 'pending' || state.scrollEnd.wait.timer !== wait.timer) {
				return brnScrollAreaUnchanged(state);
			}
			return {
				state: { ...state, scrollEnd: { kind: 'none' }, source: brnScrollAreaSourceRested(state.source) },
				commands: [],
			};
		}
		case 'animations-delay': {
			if (state.parts.viewport !== wait.viewport) return brnScrollAreaUnchanged(state);
			return { state, commands: [{ type: 'await-animations', wait: { kind: 'animations', viewport: wait.viewport } }] };
		}
		case 'animations': {
			if (state.parts.viewport !== wait.viewport) return brnScrollAreaUnchanged(state);
			return { state, commands: [{ type: 'measure', timing: 'now' }] };
		}
	}
}

export function brnScrollAreaScrollEndRestarted<Part, Source>(
	step: BrnScrollAreaLiveStep<Part, Source>,
	context: BrnScrollAreaContext,
): BrnScrollAreaLiveStep<Part, Source> {
	const timer = step.state.timers + 1;
	const current = step.state.scrollEnd;
	const wait: BrnScrollAreaScrollEndWait = { kind: 'scroll-end', timer };
	return {
		state: { ...step.state, timers: timer, scrollEnd: { kind: 'pending', wait } },
		commands: [
			...step.commands,
			...cancelled<Part, Source>(current.kind === 'pending' ? current.wait : null),
			{ type: 'start-timer', wait, delay: context.scrollEndDelay },
		],
	};
}
