import type { BrnActivationDirection } from '@spartan-ng/brain/core';
import {
	BRN_TOAST_SWIPE_IDLE,
	type BrnToastSwipeEvent,
	type BrnToastSwipeState,
	type BrnToastSwipeStep,
	brnToastSwipeUpdate,
} from './brn-toast-swipe';
import { brnToastPoint } from './brn-toast-swipe-geometry';

export function swipeContext(directions: readonly BrnActivationDirection[] = ['down', 'right']) {
	return { directions };
}

export const press = (x = 0, y = 0, pointerId = 1): BrnToastSwipeEvent => ({
	type: 'pointer-pressed',
	pointerId,
	point: brnToastPoint(x, y),
	transform: { origin: brnToastPoint(0, 0), scale: 1 },
});

export const move = (x: number, y: number, mx = 0, my = 0, pointerId = 1): BrnToastSwipeEvent => ({
	type: 'pointer-moved',
	pointerId,
	point: brnToastPoint(x, y),
	movement: brnToastPoint(mx, my),
});

export const release = (pointerId = 1): BrnToastSwipeEvent => ({ type: 'pointer-released', pointerId });

export function run(
	events: readonly BrnToastSwipeEvent[],
	directions?: readonly BrnActivationDirection[],
): BrnToastSwipeStep {
	return events.reduce<BrnToastSwipeStep>(
		(step, event) => {
			const next = brnToastSwipeUpdate(step.state, event, swipeContext(directions));
			return { state: next.state, commands: [...step.commands, ...next.commands] };
		},
		{ state: BRN_TOAST_SWIPE_IDLE, commands: [] },
	);
}

export function describeSwipe(state: BrnToastSwipeState): string {
	switch (state.kind) {
		case 'idle':
			return 'idle';
		case 'dismissed':
			return `dismissed:${state.direction}:${state.movement.x},${state.movement.y}`;
		case 'tracking':
			return `tracking#${state.pointerId}:${state.phase}:${state.drag.x},${state.drag.y}:${state.direction ?? '-'}${state.cancelled ? ':cancelled' : ''}`;
	}
}
