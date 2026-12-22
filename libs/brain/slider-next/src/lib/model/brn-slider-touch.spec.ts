import { describe, expect, it } from 'vitest';
import type { BrnSliderContext, BrnSliderGesture, BrnSliderState } from './brn-slider-model';
import { nextBrnSliderState } from './brn-slider-steps';
import {
	BRN_SLIDER_TABLE_COLUMNS,
	BRN_SLIDER_TABLE_CONTEXT,
	BRN_SLIDER_TABLE_STARTS,
} from './brn-slider-table-fixture.test';

const beforeTheDrag = BRN_SLIDER_TABLE_STARTS['live/pressed/touch-started/moves-2'];

function movedOnce(state: BrnSliderState, context: Partial<BrnSliderContext>): BrnSliderState {
	return nextBrnSliderState(state, BRN_SLIDER_TABLE_COLUMNS['touch-moved'], {
		...BRN_SLIDER_TABLE_CONTEXT,
		...context,
	}).state;
}

function gestureOf(state: BrnSliderState): BrnSliderGesture | null {
	return state.kind === 'live' ? state.gesture : null;
}

describe('the third move of a touch', () => {
	it('starts the drag when it finds a value', () => {
		expect(gestureOf(movedOnce(beforeTheDrag, {}))).toMatchObject({
			input: { kind: 'touch-dragged', identifier: 3 },
		});
	});

	it('does not start the drag when the pressed value is gone', () => {
		expect(gestureOf(movedOnce(beforeTheDrag, { value: [], values: [] }))).toMatchObject({
			applied: null,
			input: { kind: 'touch-started', identifier: 3, moves: 3 },
		});
	});

	it('does not start the drag when the thumbs would come too close, and starts it on the next free move', () => {
		const held = movedOnce(beforeTheDrag, { collision: 'none', values: [20, 60, 61], minStepsBetweenValues: 5 });
		expect(gestureOf(held)).toMatchObject({ input: { kind: 'touch-started', identifier: 3, moves: 3 } });
		expect(gestureOf(movedOnce(held, {}))).toMatchObject({ input: { kind: 'touch-dragged', identifier: 3 } });
	});

	it('ends the gesture when the slider became disabled', () => {
		expect(gestureOf(movedOnce(beforeTheDrag, { disabled: true }))).toEqual({ kind: 'idle' });
	});
});
