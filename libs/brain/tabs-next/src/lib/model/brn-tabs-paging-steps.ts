import type { BrnMs, BrnPx } from '@spartan-ng/brain/core';
import {
	BRN_TABS_PAGING_VIEW_FRACTION,
	type BrnTabsPagingCommand,
	type BrnTabsPagingEvent,
	type BrnTabsPagingLabel,
	type BrnTabsPagingMetrics,
	type BrnTabsPagingShared,
	type BrnTabsPagingState,
	type BrnTabsPagingStep,
	type BrnTabsScrollDirection,
} from './brn-tabs-paging-model';
import { brnTabsPixels } from './brn-tabs-pixels';

type Live = Exclude<BrnTabsPagingState, { kind: 'destroyed' }>;

export interface BrnTabsPagingTiming {
	readonly holdDelay: BrnMs;
	readonly holdInterval: BrnMs;
}

function sharedOf(state: BrnTabsPagingState): BrnTabsPagingShared {
	return {
		distance: state.distance,
		max: state.max,
		paginated: state.paginated,
		disabled: state.disabled,
		direction: state.direction,
		holds: state.holds,
	};
}

function unchanged<Label>(state: BrnTabsPagingState): BrnTabsPagingStep<Label> {
	return { state, commands: [] };
}

function clamped(position: number, max: BrnPx): BrnPx {
	return brnTabsPixels(Math.max(0, Math.min(max, position)));
}

function measured(shared: BrnTabsPagingShared, metrics: BrnTabsPagingMetrics): BrnTabsPagingShared {
	if (shared.disabled) return { ...shared, paginated: false, direction: metrics.direction };
	const paginated = metrics.content > metrics.host;
	const max = clamped(metrics.content - metrics.view, metrics.content);
	return {
		...shared,
		paginated,
		max,
		direction: metrics.direction,
		distance: paginated ? clamped(shared.distance, max) : clamped(0, max),
	};
}

function scrolled(shared: BrnTabsPagingShared, position: number, metrics: BrnTabsPagingMetrics): BrnTabsPagingShared {
	if (shared.disabled) return shared;
	const next = measured(shared, metrics);
	return { ...next, distance: clamped(position, next.max) };
}

function paged(
	shared: BrnTabsPagingShared,
	toward: BrnTabsScrollDirection,
	metrics: BrnTabsPagingMetrics,
): BrnTabsPagingShared {
	const amount = ((toward === 'before' ? -1 : 1) * metrics.view) / BRN_TABS_PAGING_VIEW_FRACTION;
	return scrolled(shared, shared.distance + amount, metrics);
}

function revealed(
	shared: BrnTabsPagingShared,
	label: BrnTabsPagingLabel,
	metrics: BrnTabsPagingMetrics,
): BrnTabsPagingShared {
	if (shared.disabled) return shared;
	const next = measured(shared, metrics);
	const visibleBefore = next.distance;
	const visibleAfter = next.distance + metrics.view;
	if (label.before < visibleBefore) return { ...next, distance: clamped(label.before, next.max) };
	if (label.after > visibleAfter) {
		const shift = Math.min(label.after - visibleAfter, label.before - visibleBefore);
		return { ...next, distance: clamped(next.distance + shift, next.max) };
	}
	return next;
}

function released<Label>(state: Live): BrnTabsPagingStep<Label> {
	switch (state.kind) {
		case 'resting': {
			return unchanged(state);
		}
		case 'holding': {
			return { state: { ...sharedOf(state), kind: 'resting' }, commands: [{ type: 'cancel-hold', hold: state.holds }] };
		}
	}
}

function resting<Label>(state: Live, shared: BrnTabsPagingShared): BrnTabsPagingStep<Label> {
	const stop: readonly BrnTabsPagingCommand<Label>[] =
		state.kind === 'holding' ? [{ type: 'cancel-hold', hold: state.holds }] : [];
	return { state: { ...shared, kind: 'resting' }, commands: stop };
}

function holdElapsed<Label>(
	state: Live,
	event: Extract<BrnTabsPagingEvent<Label>, { type: 'hold-elapsed' }>,
	timing: BrnTabsPagingTiming,
): BrnTabsPagingStep<Label> {
	switch (state.kind) {
		case 'resting': {
			return unchanged(state);
		}
		case 'holding': {
			if (state.holds !== event.hold) return unchanged(state);
			const shared = paged(sharedOf(state), state.toward, event.metrics);
			if (shared.distance === 0 || shared.distance >= shared.max) {
				return { state: { ...shared, kind: 'resting' }, commands: [] };
			}
			return {
				state: { ...shared, kind: 'holding', toward: state.toward },
				commands: [{ type: 'await-hold', hold: state.holds, delay: timing.holdInterval }],
			};
		}
	}
}

function live<Label>(
	state: Live,
	event: BrnTabsPagingEvent<Label>,
	timing: BrnTabsPagingTiming,
): BrnTabsPagingStep<Label> {
	const shared = sharedOf(state);
	switch (event.type) {
		case 'disabled-input-changed': {
			return {
				state: { ...state, disabled: event.disabled, paginated: event.disabled ? false : state.paginated },
				commands: [{ type: 'measure-track' }],
			};
		}
		case 'layout-changed': {
			return { state, commands: [{ type: 'measure-track' }] };
		}
		case 'track-measured': {
			return { state: { ...state, ...measured(shared, event.metrics) }, commands: [] };
		}
		case 'paginator-clicked': {
			return resting(state, paged(shared, event.toward, event.metrics));
		}
		case 'paginator-pressed': {
			if (!event.primary) return unchanged(state);
			const hold = state.holds + 1;
			const stop: readonly BrnTabsPagingCommand<Label>[] =
				state.kind === 'holding' ? [{ type: 'cancel-hold', hold: state.holds }] : [];
			return {
				state: { ...shared, kind: 'holding', toward: event.toward, holds: hold },
				commands: [...stop, { type: 'await-hold', hold, delay: timing.holdDelay }],
			};
		}
		case 'hold-elapsed': {
			return holdElapsed(state, event, timing);
		}
		case 'hold-released': {
			return released(state);
		}
		case 'label-focused': {
			return {
				state,
				commands: [
					{ type: 'emit-index-focused', index: event.index },
					{ type: 'measure-label', label: event.label },
				],
			};
		}
		case 'label-activated': {
			return { state, commands: [{ type: 'measure-label', label: event.label }] };
		}
		case 'label-measured': {
			return { state: { ...state, ...revealed(shared, event.label, event.metrics) }, commands: [] };
		}
		case 'label-key-activated': {
			if (event.selected || event.disabled) return unchanged(state);
			return { state, commands: [{ type: 'emit-select-focused', index: event.index }] };
		}
		case 'program-scroll': {
			return { state: { ...state, ...scrolled(shared, event.position, event.metrics) }, commands: [] };
		}
		case 'destroyed': {
			return resting<Label>(state, shared).commands.length === 0
				? { state: { ...shared, kind: 'destroyed' }, commands: [] }
				: { state: { ...shared, kind: 'destroyed' }, commands: [{ type: 'cancel-hold', hold: state.holds }] };
		}
	}
}

export function nextBrnTabsPagingState<Label>(
	state: BrnTabsPagingState,
	event: BrnTabsPagingEvent<Label>,
	timing: BrnTabsPagingTiming,
): BrnTabsPagingStep<Label> {
	switch (state.kind) {
		case 'destroyed': {
			return unchanged(state);
		}
		case 'resting':
		case 'holding': {
			return live(state, event, timing);
		}
	}
}

export function brnTabsPagingOffset(state: BrnTabsPagingState): number {
	const distance = Math.round(state.distance);
	return state.direction === 'ltr' ? -distance : distance;
}

export function brnTabsPagingAtStart(state: BrnTabsPagingState): boolean {
	return state.disabled || state.distance === 0;
}

export function brnTabsPagingAtEnd(state: BrnTabsPagingState): boolean {
	return state.disabled || state.distance === state.max;
}
