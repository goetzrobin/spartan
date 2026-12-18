import { brnPx } from '@spartan-ng/brain/core/pure';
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
	nestedDrawerPresent: false,
};

const after: BrnDrawerContext = { ...before, snapPoints: [0.25, 1] };

function selected(state: BrnDrawerState, context: BrnDrawerContext): unknown {
	return state.kind === 'destroyed' ? 'destroyed' : brnDrawerSelectedSnapPoint(state.snap, context);
}

function at(value: number, input: BrnDrawerSnapInput['kind']): BrnDrawerState {
	const initial = brnInitialDrawerState({ kind: 'set', value }, before);
	const measured = nextBrnDrawerState(initial, { type: 'measured', layout }, before).state;
	return input === 'set'
		? measured
		: nextBrnDrawerState(measured, { type: 'snap-point-input', input: { kind: 'unset' } }, before).state;
}

describe('BrnDrawer snap points input', () => {
	it('reads an uncontrolled snap point that the new list no longer holds as the default, without emitting', () => {
		const step = nextBrnDrawerState(at(0.5, 'unset'), { type: 'snap-points-input' }, after);
		expect(selected(step.state, after)).toBe(0.25);
		expect(step.commands).toEqual([]);
	});

	it('derives the fallback on read and leaves the stored snap point as it was', () => {
		const held = at(0.5, 'unset');
		const step = nextBrnDrawerState(held, { type: 'snap-points-input' }, after);
		expect(step.state).toBe(held);
		expect(selected(held, after)).toBe(0.25);
		expect(selected(held, before)).toBe(0.5);
	});

	it('keeps an uncontrolled snap point that the new list still holds', () => {
		const step = nextBrnDrawerState(at(1, 'unset'), { type: 'snap-points-input' }, after);
		expect(selected(step.state, after)).toBe(1);
	});

	it('reads the old value again when it comes back into the list, as Base UI does', () => {
		const shrunk = nextBrnDrawerState(at(0.5, 'unset'), { type: 'snap-points-input' }, after).state;
		expect(selected(nextBrnDrawerState(shrunk, { type: 'snap-points-input' }, before).state, before)).toBe(0.5);
	});

	it('never touches a controlled snap point', () => {
		const step = nextBrnDrawerState(at(0.5, 'set'), { type: 'snap-points-input' }, after);
		expect(selected(step.state, after)).toBe(0.5);
	});

	it('starts an uncontrolled drawer on the default even when the list does not hold it', () => {
		const unlisted: BrnDrawerContext = { ...before, defaultSnapPoint: 0.75 };
		expect(selected(brnInitialDrawerState({ kind: 'unset' }, unlisted), unlisted)).toBe(0.75);
	});
});
