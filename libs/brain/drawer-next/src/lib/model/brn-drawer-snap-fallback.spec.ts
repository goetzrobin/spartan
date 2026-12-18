import { brnPx } from '@spartan-ng/brain/core';
import { describe, expect, it } from 'vitest';
import { brnDrawerSelectedSnapPoint } from './brn-drawer-derived';
import type { BrnDrawerContext, BrnDrawerLayout, BrnDrawerSnapInput, BrnDrawerState } from './brn-drawer-model';
import { brnInitialDrawerState } from './brn-drawer-model';
import { nextBrnDrawerState } from './brn-drawer-steps';

const layout: BrnDrawerLayout = {
	popupHeight: brnPx(300),
	popupWidth: brnPx(200),
	viewportHeight: brnPx(400),
	rootFontSize: brnPx(16),
};

const before: BrnDrawerContext = {
	swipeDirection: 'down',
	snapPoints: [0.25, 0.5, 1],
	defaultSnapPoint: 0.25,
	snapToSequentialPoints: false,
	swipeEnabled: true,
};

const after: BrnDrawerContext = { ...before, snapPoints: [0.25, 1] };

function selected(state: BrnDrawerState): unknown {
	return state.kind === 'destroyed' ? 'destroyed' : brnDrawerSelectedSnapPoint(state.snap);
}

function at(value: number, input: BrnDrawerSnapInput['kind']): BrnDrawerState {
	const initial = brnInitialDrawerState({ kind: 'set', value }, before);
	const measured = nextBrnDrawerState(initial, { type: 'measured', layout }, before).state;
	return input === 'set'
		? measured
		: nextBrnDrawerState(measured, { type: 'snap-point-input', input: { kind: 'unset' } }, before).state;
}

describe('BrnDrawer snap points input', () => {
	it('resets an uncontrolled snap point that the new list no longer holds to the default, without emitting', () => {
		const step = nextBrnDrawerState(at(0.5, 'unset'), { type: 'snap-points-input' }, after);
		expect(selected(step.state)).toBe(0.25);
		expect(step.commands).toEqual([]);
	});

	it('keeps an uncontrolled snap point that the new list still holds', () => {
		const step = nextBrnDrawerState(at(1, 'unset'), { type: 'snap-points-input' }, after);
		expect(selected(step.state)).toBe(1);
	});

	it('keeps the default once reset, when the old value comes back into the list', () => {
		const reset = nextBrnDrawerState(at(0.5, 'unset'), { type: 'snap-points-input' }, after).state;
		expect(selected(nextBrnDrawerState(reset, { type: 'snap-points-input' }, before).state)).toBe(0.25);
	});

	it('never touches a controlled snap point', () => {
		const step = nextBrnDrawerState(at(0.5, 'set'), { type: 'snap-points-input' }, after);
		expect(selected(step.state)).toBe(0.5);
	});

	it('starts an uncontrolled drawer on the default even when the list does not hold it', () => {
		const unlisted: BrnDrawerContext = { ...before, defaultSnapPoint: 0.75 };
		expect(selected(brnInitialDrawerState({ kind: 'unset' }, unlisted))).toBe(0.75);
	});
});
