import type { BrnToggleDataState, BrnToggleState } from './brn-toggle-model';

export function brnToggleDisabled<Change, Touched>(state: BrnToggleState<Change, Touched>): boolean {
	return state.disabled || state.form.disabled;
}

export function brnToggleDataState<Change, Touched>(state: BrnToggleState<Change, Touched>): BrnToggleDataState {
	return state.pressed ? 'on' : 'off';
}

export function brnToggleWrittenPressed(value: unknown): boolean {
	return value === true;
}
