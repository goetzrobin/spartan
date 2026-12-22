import type { BrnPointerType } from '@spartan-ng/brain/core';
import type { BrnSliderGesture, BrnSliderPressInput } from './brn-slider-model';

export function brnSliderPressInputOf(pointerType: BrnPointerType, pointerId: number): BrnSliderPressInput {
	switch (pointerType) {
		case 'mouse': {
			return { kind: 'pointer', pointerId };
		}
		case 'touch':
		case 'pen': {
			return { kind: 'touch-pending', pointerId };
		}
	}
}

export function brnSliderPointerOf(gesture: BrnSliderGesture): number | null {
	if (gesture.kind === 'idle') return null;
	switch (gesture.input.kind) {
		case 'pointer':
		case 'touch-pending':
		case 'touch-tracked': {
			return gesture.input.pointerId;
		}
		case 'touch-started':
		case 'touch-dragged': {
			return null;
		}
	}
}

export function brnSliderFingerOf(gesture: BrnSliderGesture): number | null {
	if (gesture.kind === 'idle') return null;
	switch (gesture.input.kind) {
		case 'pointer':
		case 'touch-pending': {
			return null;
		}
		case 'touch-tracked':
		case 'touch-started':
		case 'touch-dragged': {
			return gesture.input.identifier;
		}
	}
}
