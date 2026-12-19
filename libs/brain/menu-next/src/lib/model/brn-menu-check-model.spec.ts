import { describe, expect, it } from 'vitest';
import {
	type BrnMenuCheckControl,
	type BrnMenuCheckState,
	brnInitialMenuCheckState,
	brnMenuCheckValue,
	nextBrnMenuCheckState,
} from './brn-menu-check-model';

const unset: BrnMenuCheckControl<never> = { kind: 'unset' };

describe('menu check model', () => {
	it('starts on the default value', () => {
		expect(brnInitialMenuCheckState<boolean>()).toEqual({ kind: 'default' });
		expect(brnMenuCheckValue(brnInitialMenuCheckState<boolean>(), unset, true)).toBe(true);
	});

	it('remembers an uncontrolled choice over the default', () => {
		const step = nextBrnMenuCheckState(brnInitialMenuCheckState<boolean>(), { type: 'chosen', value: false });
		expect(step).toEqual({ state: { kind: 'chosen', value: false }, commands: [], result: null });
		expect(brnMenuCheckValue(step.state, unset, true)).toBe(false);
	});

	it('keeps the same state object when the same value is chosen again', () => {
		const chosen: BrnMenuCheckState<string> = { kind: 'chosen', value: 'x' };
		expect(nextBrnMenuCheckState(chosen, { type: 'chosen', value: 'x' }).state).toBe(chosen);
		expect(nextBrnMenuCheckState(chosen, { type: 'chosen', value: 'y' }).state).toEqual({ kind: 'chosen', value: 'y' });
	});

	it('lets a controlled value win over a choice and the default, null included', () => {
		const chosen: BrnMenuCheckState<string | null> = { kind: 'chosen', value: 'x' };
		expect(brnMenuCheckValue(chosen, { kind: 'set', value: null }, 'd')).toBeNull();
		expect(brnMenuCheckValue(brnInitialMenuCheckState<string | null>(), { kind: 'set', value: 'c' }, 'd')).toBe('c');
	});

	it('has one outcome for every (state kind x event type) pair', () => {
		const table: Record<BrnMenuCheckState<string>['kind'], string> = {
			default: 'chosen:y',
			chosen: 'chosen:y',
		};
		const starts: Record<BrnMenuCheckState<string>['kind'], BrnMenuCheckState<string>> = {
			default: { kind: 'default' },
			chosen: { kind: 'chosen', value: 'x' },
		};
		const kinds: readonly BrnMenuCheckState<string>['kind'][] = ['default', 'chosen'];
		for (const kind of kinds) {
			const next = nextBrnMenuCheckState(starts[kind], { type: 'chosen', value: 'y' });
			const label = next.state.kind === 'chosen' ? `chosen:${next.state.value}` : next.state.kind;
			expect(`${label}${next.commands.length === 0 ? '' : ' +commands'}`).toBe(table[kind]);
		}
	});
});
