import type { BrnOrientation } from '@spartan-ng/brain/core';
import type {
	BrnScrollAreaCommand,
	BrnScrollAreaContext,
	BrnScrollAreaLive,
	BrnScrollAreaPosition,
	BrnScrollAreaWait,
} from './brn-scroll-area-model';

export interface BrnScrollAreaLiveStep<Part, Source> {
	readonly state: BrnScrollAreaLive<Part>;
	readonly commands: readonly BrnScrollAreaCommand<Part, Source>[];
}

export function brnScrollAreaUnchanged<Part, Source>(
	state: BrnScrollAreaLive<Part>,
): BrnScrollAreaLiveStep<Part, Source> {
	return { state, commands: [] };
}

export function brnScrollAreaStartScrolling<Part, Source>(
	step: BrnScrollAreaLiveStep<Part, Source>,
	orientation: BrnOrientation,
	context: BrnScrollAreaContext,
): BrnScrollAreaLiveStep<Part, Source> {
	const timer = step.state.timers + 1;
	const activity = { ...step.state.activity, [orientation]: { kind: 'scrolling', timer } };
	return {
		state: { ...step.state, timers: timer, activity },
		commands: [
			...step.commands,
			{ type: 'start-timer', wait: { kind: 'scrolling', orientation, timer }, delay: context.scrollTimeout },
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

export function brnScrollAreaWaitEnded<Part, Source>(
	state: BrnScrollAreaLive<Part>,
	wait: BrnScrollAreaWait,
): BrnScrollAreaLiveStep<Part, Source> {
	switch (wait.kind) {
		case 'scrolling': {
			const current = state.activity[wait.orientation];
			if (current.kind !== 'scrolling' || current.timer !== wait.timer) return brnScrollAreaUnchanged(state);
			return {
				state: { ...state, activity: { ...state.activity, [wait.orientation]: { kind: 'still' } } },
				commands: [],
			};
		}
		case 'scroll-end': {
			if (state.scrollEnd.kind !== 'pending' || state.scrollEnd.timer !== wait.timer) {
				return brnScrollAreaUnchanged(state);
			}
			return { state: { ...state, scrollEnd: { kind: 'none' }, source: { kind: 'programmatic' } }, commands: [] };
		}
	}
}

export function brnScrollAreaScrollEndRestarted<Part, Source>(
	step: BrnScrollAreaLiveStep<Part, Source>,
	context: BrnScrollAreaContext,
): BrnScrollAreaLiveStep<Part, Source> {
	const timer = step.state.timers + 1;
	return {
		state: { ...step.state, timers: timer, scrollEnd: { kind: 'pending', timer } },
		commands: [
			...step.commands,
			{ type: 'start-timer', wait: { kind: 'scroll-end', timer }, delay: context.scrollEndDelay },
		],
	};
}
