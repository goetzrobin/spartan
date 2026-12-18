import type { BrnSliderState, BrnSliderStep } from './brn-slider-model';

export const BRN_SLIDER_IGNORED = { decision: 'ignored' } as const;
export const BRN_SLIDER_ACCEPTED = { decision: 'accepted' } as const;

export function brnSliderIgnored<Cause>(state: BrnSliderState): BrnSliderStep<Cause> {
	return { state, commands: [], result: BRN_SLIDER_IGNORED };
}
