import type {
	BrnPopoverSizeContext,
	BrnPopoverSizeEvent,
	BrnPopoverSizeState,
	BrnPopoverSizeStep,
} from './brn-popover-size';
import {
	type BrnPopoverSizingOf,
	become,
	closing,
	firstMeasured,
	fixed,
	measureFirst,
	released,
	remeasure,
	remeasured,
	removed,
	stay,
} from './brn-popover-size-moves';

function fromUnsized(state: BrnPopoverSizeState, event: BrnPopoverSizeEvent): BrnPopoverSizeStep {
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
		case 'animations-interrupted': {
			return stay(state);
		}
	}
}

function fromResting(state: BrnPopoverSizeState, event: BrnPopoverSizeEvent): BrnPopoverSizeStep {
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
		case 'animations-interrupted': {
			return stay(state);
		}
	}
}

function fromUnmeasured(
	state: BrnPopoverSizeState,
	sizing: BrnPopoverSizingOf<'unmeasured'>,
	event: BrnPopoverSizeEvent,
	context: BrnPopoverSizeContext,
): BrnPopoverSizeStep {
	switch (event.type) {
		case 'viewport-removed': {
			return removed(state);
		}
		case 'content-swapped': {
			return measureFirst(state);
		}
		case 'popup-closed': {
			return become(state, { kind: 'resting' });
		}
		case 'content-measured': {
			return firstMeasured(state, sizing, event, context);
		}
		case 'viewport-registered':
		case 'popup-opened':
		case 'popup-closing':
		case 'frame-painted':
		case 'animations-finished':
		case 'animations-interrupted': {
			return stay(state);
		}
	}
}

function fromAuto(
	state: BrnPopoverSizeState,
	sizing: BrnPopoverSizingOf<'auto'>,
	event: BrnPopoverSizeEvent,
	context: BrnPopoverSizeContext,
): BrnPopoverSizeStep {
	switch (event.type) {
		case 'viewport-removed': {
			return removed(state);
		}
		case 'popup-opened':
		case 'content-swapped': {
			return remeasure(state, sizing.size);
		}
		case 'popup-closing': {
			return closing(state, sizing.size, context);
		}
		case 'popup-closed': {
			return become(state, { kind: 'resting' });
		}
		case 'viewport-registered':
		case 'content-measured':
		case 'frame-painted':
		case 'animations-finished':
		case 'animations-interrupted': {
			return stay(state);
		}
	}
}

function fromRemeasuring(
	state: BrnPopoverSizeState,
	sizing: BrnPopoverSizingOf<'remeasuring'>,
	event: BrnPopoverSizeEvent,
	context: BrnPopoverSizeContext,
): BrnPopoverSizeStep {
	switch (event.type) {
		case 'viewport-removed': {
			return removed(state);
		}
		case 'popup-opened':
		case 'content-swapped': {
			return remeasure(state, sizing.from);
		}
		case 'popup-closing': {
			return closing(state, sizing.from, context);
		}
		case 'popup-closed': {
			return become(state, { kind: 'resting' });
		}
		case 'content-measured': {
			return remeasured(state, sizing, event, context);
		}
		case 'viewport-registered':
		case 'frame-painted':
		case 'animations-finished':
		case 'animations-interrupted': {
			return stay(state);
		}
	}
}

function fromMorphing(
	state: BrnPopoverSizeState,
	sizing: BrnPopoverSizingOf<'morphing'>,
	event: BrnPopoverSizeEvent,
	context: BrnPopoverSizeContext,
): BrnPopoverSizeStep {
	switch (event.type) {
		case 'viewport-removed': {
			return removed(state);
		}
		case 'popup-opened':
		case 'content-swapped': {
			return remeasure(state, sizing.to);
		}
		case 'popup-closing': {
			return closing(state, sizing.to, context);
		}
		case 'popup-closed': {
			return become(state, { kind: 'resting' });
		}
		case 'frame-painted': {
			if (event.run !== sizing.run) return stay(state);
			return become(state, { kind: 'pinned', size: sizing.to, run: sizing.run }, [
				fixed(sizing.to, sizing.to),
				{ type: 'await-frame', run: sizing.run },
			]);
		}
		case 'viewport-registered':
		case 'content-measured':
		case 'animations-finished':
		case 'animations-interrupted': {
			return stay(state);
		}
	}
}

function fromPinned(
	state: BrnPopoverSizeState,
	sizing: BrnPopoverSizingOf<'pinned'>,
	event: BrnPopoverSizeEvent,
	context: BrnPopoverSizeContext,
): BrnPopoverSizeStep {
	switch (event.type) {
		case 'viewport-removed': {
			return removed(state);
		}
		case 'popup-opened':
		case 'content-swapped': {
			return remeasure(state, sizing.size);
		}
		case 'popup-closing': {
			return closing(state, sizing.size, context);
		}
		case 'popup-closed': {
			return become(state, { kind: 'resting' });
		}
		case 'frame-painted':
		case 'animations-interrupted': {
			return event.run === sizing.run ? stay(state, [{ type: 'await-animations', run: sizing.run }]) : stay(state);
		}
		case 'animations-finished': {
			if (event.run !== sizing.run) return stay(state);
			return become(state, { kind: 'auto', size: sizing.size }, [released(sizing.size)]);
		}
		case 'viewport-registered':
		case 'content-measured': {
			return stay(state);
		}
	}
}

function fromHeld(
	state: BrnPopoverSizeState,
	sizing: BrnPopoverSizingOf<'held'>,
	event: BrnPopoverSizeEvent,
): BrnPopoverSizeStep {
	switch (event.type) {
		case 'viewport-removed': {
			return removed(state);
		}
		case 'popup-opened': {
			return remeasure(state, sizing.size);
		}
		case 'popup-closed': {
			return become(state, { kind: 'resting' });
		}
		case 'viewport-registered':
		case 'content-swapped':
		case 'popup-closing':
		case 'content-measured':
		case 'frame-painted':
		case 'animations-finished':
		case 'animations-interrupted': {
			return stay(state);
		}
	}
}

export function nextBrnPopoverSizeState(
	state: BrnPopoverSizeState,
	event: BrnPopoverSizeEvent,
	context: BrnPopoverSizeContext,
): BrnPopoverSizeStep {
	const sizing = state.sizing;
	switch (sizing.kind) {
		case 'unsized': {
			return fromUnsized(state, event);
		}
		case 'resting': {
			return fromResting(state, event);
		}
		case 'unmeasured': {
			return fromUnmeasured(state, sizing, event, context);
		}
		case 'auto': {
			return fromAuto(state, sizing, event, context);
		}
		case 'remeasuring': {
			return fromRemeasuring(state, sizing, event, context);
		}
		case 'morphing': {
			return fromMorphing(state, sizing, event, context);
		}
		case 'pinned': {
			return fromPinned(state, sizing, event, context);
		}
		case 'held': {
			return fromHeld(state, sizing, event);
		}
	}
}
