import type { BrnActivationDirection } from '@spartan-ng/brain/core';
import type { BrnToastSwipeState } from './brn-toast-swipe';
import { type BrnToastPoint, brnToastPoint } from './brn-toast-swipe-geometry';

export function brnToastSwipeMovement(state: BrnToastSwipeState): BrnToastPoint {
	switch (state.kind) {
		case 'idle': {
			return brnToastPoint(0, 0);
		}
		case 'tracking': {
			return brnToastPoint(state.drag.x - state.initial.origin.x, state.drag.y - state.initial.origin.y);
		}
		case 'dismissed': {
			return state.movement;
		}
	}
}

export function brnToastSwipeDirection(state: BrnToastSwipeState): BrnActivationDirection | null {
	switch (state.kind) {
		case 'idle': {
			return null;
		}
		case 'tracking': {
			return state.direction;
		}
		case 'dismissed': {
			return state.direction;
		}
	}
}

export function brnToastSwipeTransform(state: BrnToastSwipeState): string | null {
	switch (state.kind) {
		case 'idle':
		case 'dismissed': {
			return null;
		}
		case 'tracking': {
			return `translateX(${state.drag.x}px) translateY(${state.drag.y}px) scale(${state.initial.scale})`;
		}
	}
}
