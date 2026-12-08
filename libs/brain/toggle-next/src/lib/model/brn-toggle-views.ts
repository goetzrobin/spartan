import type { BrnToggleDataState } from './brn-toggle-model';

export function brnToggleDataState(pressed: boolean): BrnToggleDataState {
	return pressed ? 'on' : 'off';
}
