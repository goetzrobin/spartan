import type { BrnPopoverSizeEvent, BrnPopoverSizeState, BrnPopoverSizeStep } from './brn-popover-size';
import { become, measureFirst, removed, stay } from './brn-popover-size-moves';

export function fromUnsized(state: BrnPopoverSizeState, event: BrnPopoverSizeEvent): BrnPopoverSizeStep {
	switch (event.type) {
		case 'viewport-registered': {
			return event.open ? measureFirst(state) : become(state, { kind: 'resting' });
		}
		case 'viewport-removed':
		case 'popup-opened':
		case 'content-swapped':
		case 'popup-closing':
		case 'popup-closed':
		case 'content-measured':
		case 'frame-painted':
		case 'animations-finished':
		case 'measure-skipped':
		case 'frame-refused':
		case 'animations-interrupted': {
			return stay(state);
		}
	}
}

export function fromResting(state: BrnPopoverSizeState, event: BrnPopoverSizeEvent): BrnPopoverSizeStep {
	switch (event.type) {
		case 'viewport-registered': {
			return event.open ? measureFirst(state) : stay(state);
		}
		case 'viewport-removed': {
			return removed(state);
		}
		case 'popup-opened': {
			return measureFirst(state);
		}
		case 'content-swapped':
		case 'popup-closing':
		case 'popup-closed':
		case 'content-measured':
		case 'frame-painted':
		case 'animations-finished':
		case 'measure-skipped':
		case 'frame-refused':
		case 'animations-interrupted': {
			return stay(state);
		}
	}
}
