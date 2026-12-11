import type {
	BrnPopoverSizeContext,
	BrnPopoverSizeEvent,
	BrnPopoverSizeState,
	BrnPopoverSizeStep,
} from './brn-popover-size';
import {
	BRN_POPOVER_NOTHING_SHOWN,
	type BrnPopoverSizingOf,
	become,
	closing,
	measureFirst,
	remeasure,
	removed,
	stay,
} from './brn-popover-size-moves';

export function fromUnsized(state: BrnPopoverSizeState, event: BrnPopoverSizeEvent): BrnPopoverSizeStep {
	switch (event.type) {
		case 'viewport-registered': {
			return event.open ? measureFirst(state, BRN_POPOVER_NOTHING_SHOWN) : become(state, { kind: 'resting' });
		}
		case 'viewport-removed':
		case 'popup-opened':
		case 'content-swapped':
		case 'content-mutated':
		case 'payload-changed':
		case 'popup-closing':
		case 'popup-closed':
		case 'content-measured':
		case 'frame-painted':
		case 'animations-finished':
		case 'measure-skipped':
		case 'frame-refused':
		case 'layout-resized':
		case 'animations-interrupted': {
			return stay(state);
		}
	}
}

export function fromResting(state: BrnPopoverSizeState, event: BrnPopoverSizeEvent): BrnPopoverSizeStep {
	switch (event.type) {
		case 'viewport-registered': {
			return event.open ? measureFirst(state, BRN_POPOVER_NOTHING_SHOWN) : stay(state);
		}
		case 'viewport-removed': {
			return removed(state);
		}
		case 'popup-opened': {
			return measureFirst(state, BRN_POPOVER_NOTHING_SHOWN);
		}
		case 'content-swapped':
		case 'content-mutated':
		case 'payload-changed':
		case 'popup-closing':
		case 'popup-closed':
		case 'content-measured':
		case 'frame-painted':
		case 'animations-finished':
		case 'measure-skipped':
		case 'frame-refused':
		case 'layout-resized':
		case 'animations-interrupted': {
			return stay(state);
		}
	}
}

export function fromKept(
	state: BrnPopoverSizeState,
	sizing: BrnPopoverSizingOf<'kept'>,
	event: BrnPopoverSizeEvent,
	context: BrnPopoverSizeContext,
): BrnPopoverSizeStep {
	switch (event.type) {
		case 'viewport-removed': {
			return removed(state);
		}
		case 'popup-opened':
		case 'content-swapped':
		case 'content-mutated':
		case 'payload-changed':
		case 'layout-resized': {
			return remeasure(state, sizing.size, 'pinned');
		}
		case 'popup-closing': {
			return closing(state, sizing.size, context);
		}
		case 'popup-closed': {
			return become(state, { kind: 'resting' });
		}
		case 'viewport-registered':
		case 'content-measured':
		case 'measure-skipped':
		case 'frame-painted':
		case 'frame-refused':
		case 'animations-finished':
		case 'animations-interrupted': {
			return stay(state);
		}
	}
}
