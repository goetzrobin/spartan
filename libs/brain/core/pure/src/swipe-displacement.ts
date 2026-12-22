import type { BrnActivationDirection } from './transition-vocabulary';

export function brnSwipeDisplacement(direction: BrnActivationDirection, x: number, y: number): number {
	switch (direction) {
		case 'down': {
			return y;
		}
		case 'up': {
			return -y;
		}
		case 'right': {
			return x;
		}
		case 'left': {
			return -x;
		}
	}
}
