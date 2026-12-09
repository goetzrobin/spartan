import type { BrnMs, BrnPx } from '@spartan-ng/brain/core';
import {
	brnTabsPagingMeasured,
	brnTabsPagingPaged,
	brnTabsPagingRevealed,
	brnTabsPagingScrolled,
} from './brn-tabs-paging-geometry';
import type {
	BrnTabsPagingCommand,
	BrnTabsPagingEvent,
	BrnTabsPagingMetrics,
	BrnTabsPagingShared,
	BrnTabsPagingState,
	BrnTabsPagingStep,
	BrnTabsScrollDirection,
	BrnTabsScrollTarget,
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
		mode: state.mode,
		direction: state.direction,
		holds: state.holds,
	};
}

function unchanged<Label>(state: BrnTabsPagingState): BrnTabsPagingStep<Label> {
	return { state, commands: [] };
}

function stops<Label>(state: Live): readonly BrnTabsPagingCommand<Label>[] {
	switch (state.kind) {
		case 'resting': {
			return [];
		}
		case 'holding': {
			return [{ type: 'cancel-hold', hold: state.holds }];
		}
	}
}

function resting<Label>(state: Live, shared: BrnTabsPagingShared): BrnTabsPagingStep<Label> {
	return { state: { ...shared, kind: 'resting' }, commands: stops(state) };
}

function kept<Label>(
	state: Live,
	shared: BrnTabsPagingShared,
	commands: readonly BrnTabsPagingCommand<Label>[],
): BrnTabsPagingStep<Label> {
	switch (state.kind) {
		case 'resting': {
			return { state: { ...shared, kind: 'resting' }, commands };
		}
		case 'holding': {
			if (shared.mode !== 'paginated') {
				return { state: { ...shared, kind: 'resting' }, commands: [...stops<Label>(state), ...commands] };
			}
			return { state: { ...shared, kind: 'holding', toward: state.toward }, commands };
		}
	}
}

function pressed<Label>(
	state: Live,
	toward: BrnTabsScrollDirection,
	timing: BrnTabsPagingTiming,
): BrnTabsPagingStep<Label> {
	const hold = state.holds + 1;
	return {
		state: { ...sharedOf(state), kind: 'holding', toward, holds: hold },
		commands: [
			...stops<Label>(state),
			{ type: 'await-hold', hold, delay: timing.holdDelay },
			{ type: 'watch-pointer-end', hold },
		],
	};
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
			if (event.metrics === null) return resting(state, sharedOf(state));
			const shared = brnTabsPagingPaged(sharedOf(state), state.toward, event.metrics);
			const rested: BrnTabsPagingState = { ...shared, kind: 'resting' };
			if (shared.mode !== 'paginated' || brnTabsPagingAtStart(rested) || brnTabsPagingAtEnd(rested)) {
				return { state: rested, commands: [] };
			}
			return {
				state: { ...shared, kind: 'holding', toward: state.toward },
				commands: [{ type: 'await-hold', hold: state.holds, delay: timing.holdInterval }],
			};
		}
	}
}

function pointerEnded<Label>(state: Live, hold: number): BrnTabsPagingStep<Label> {
	switch (state.kind) {
		case 'resting': {
			return unchanged(state);
		}
		case 'holding': {
			return state.holds === hold ? resting(state, sharedOf(state)) : unchanged(state);
		}
	}
}

function disabledChanged<Label>(state: Live, disabled: boolean): BrnTabsPagingStep<Label> {
	const shared = sharedOf(state);
	const measure: readonly BrnTabsPagingCommand<Label>[] = [{ type: 'measure-track' }];
	if (disabled) return kept(state, { ...shared, mode: 'disabled' }, measure);
	switch (state.mode) {
		case 'disabled': {
			return kept(state, { ...shared, mode: 'fitting', distance: brnTabsPixels(0) }, measure);
		}
		case 'fitting':
		case 'paginated': {
			return kept(state, shared, measure);
		}
	}
}

function scrolledTo(
	shared: BrnTabsPagingShared,
	target: BrnTabsScrollTarget,
	metrics: BrnTabsPagingMetrics | null,
): BrnTabsPagingShared {
	switch (target.kind) {
		case 'position': {
			return brnTabsPagingScrolled(shared, target.position, metrics);
		}
		case 'start': {
			return brnTabsPagingScrolled(shared, brnTabsPixels(0), metrics);
		}
		case 'end': {
			return brnTabsPagingScrolled(shared, brnTabsPagingMeasured(shared, metrics).max, metrics);
		}
		case 'nowhere': {
			return shared;
		}
	}
}

export function brnTabsScrollTargetOf(position: number): BrnTabsScrollTarget {
	if (Number.isNaN(position)) return { kind: 'nowhere' };
	if (position === Number.POSITIVE_INFINITY) return { kind: 'end' };
	if (position === Number.NEGATIVE_INFINITY) return { kind: 'start' };
	return { kind: 'position', position: brnTabsPixels(position) };
}

function live<Label>(
	state: Live,
	event: BrnTabsPagingEvent<Label>,
	timing: BrnTabsPagingTiming,
): BrnTabsPagingStep<Label> {
	const shared = sharedOf(state);
	switch (event.type) {
		case 'disabled-input-changed': {
			return disabledChanged(state, event.disabled);
		}
		case 'layout-changed':
		case 'track-rendered':
		case 'program-measure': {
			return { state, commands: [{ type: 'measure-track' }] };
		}
		case 'track-measured': {
			return kept(state, brnTabsPagingMeasured(shared, event.metrics), []);
		}
		case 'paginator-clicked': {
			if (state.mode !== 'paginated') return unchanged(state);
			return resting(state, brnTabsPagingPaged(shared, event.toward, event.metrics));
		}
		case 'paginator-pressed': {
			if (!event.primary || state.mode !== 'paginated') return unchanged(state);
			return pressed(state, event.toward, timing);
		}
		case 'pointer-ended': {
			return pointerEnded(state, event.hold);
		}
		case 'hold-elapsed': {
			return holdElapsed(state, event, timing);
		}
		case 'paginator-released':
		case 'pointer-left':
		case 'program-hold-stop': {
			return resting(state, shared);
		}
		case 'label-focused': {
			return {
				state,
				commands: [
					{ type: 'emit-index-focused', index: event.index },
					{ type: 'reset-native-scroll' },
					{ type: 'measure-label', label: event.label },
				],
			};
		}
		case 'active-label-changed':
		case 'program-reveal': {
			return { state, commands: [{ type: 'reset-native-scroll' }, { type: 'measure-label', label: event.label }] };
		}
		case 'label-measured': {
			return kept(state, brnTabsPagingRevealed(shared, event.label, event.metrics), []);
		}
		case 'label-key-activated': {
			return { state, commands: [{ type: 'emit-select-focused', index: event.index }] };
		}
		case 'program-page': {
			return resting(state, brnTabsPagingPaged(shared, event.toward, event.metrics));
		}
		case 'program-scroll': {
			return kept(state, scrolledTo(shared, event.target, event.metrics), []);
		}
		case 'destroyed': {
			return { state: { ...shared, kind: 'destroyed' }, commands: stops(state) };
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

export function brnTabsPagingOffset(state: BrnTabsPagingState): BrnPx | null {
	const distance = Math.round(state.distance);
	switch (state.mode) {
		case 'disabled': {
			return null;
		}
		case 'fitting':
		case 'paginated': {
			return brnTabsPixels(state.direction === 'ltr' ? -distance : distance);
		}
	}
}

export function brnTabsPagingAtStart(state: BrnTabsPagingState): boolean {
	return state.mode === 'disabled' || state.distance === 0;
}

export function brnTabsPagingAtEnd(state: BrnTabsPagingState): boolean {
	return state.mode === 'disabled' || state.distance === state.max;
}

export function brnTabsPagingHoldEnded<Label>(
	hold: number,
	metrics: BrnTabsPagingMetrics | null,
	outcome: 'completed' | 'refused',
): BrnTabsPagingEvent<Label> {
	switch (outcome) {
		case 'completed':
		case 'refused': {
			return { type: 'hold-elapsed', hold, metrics };
		}
	}
}
