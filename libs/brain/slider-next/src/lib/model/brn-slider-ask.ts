import type {
	BrnSliderCommand,
	BrnSliderContext,
	BrnSliderProposal,
	BrnSliderState,
	BrnSliderStep,
} from './brn-slider-model';
import { BRN_SLIDER_QUIET } from './brn-slider-model';
import { brnSliderValuesEqual } from './brn-slider-numbers';
import { BRN_SLIDER_ACCEPTED, brnSliderIgnored } from './brn-slider-results';

type Live = Extract<BrnSliderState, { readonly kind: 'live' }>;

export interface BrnSliderAsked<Cause> {
	readonly state: Live;
	readonly commands: readonly BrnSliderCommand<Cause>[];
}

export function brnSliderAsked<Cause>(
	state: Live,
	proposal: BrnSliderProposal,
	cause: Cause,
	context: BrnSliderContext,
): BrnSliderAsked<Cause> {
	if (brnSliderValuesEqual(proposal.value, context.value)) return { state, commands: [] };
	const ask = state.asks + 1;
	return {
		state: { ...state, asks: ask, ask: { kind: 'asking', ask, canceled: false, ...proposal } },
		commands: [{ type: 'ask-change', cause, ask, ...proposal }],
	};
}

export function brnSliderCancelled<Cause>(state: Live, ask: number): BrnSliderStep<Cause> {
	if (state.ask.kind !== 'asking' || state.ask.ask !== ask || state.ask.canceled) return brnSliderIgnored(state);
	return { state: { ...state, ask: { ...state.ask, canceled: true } }, commands: [], result: BRN_SLIDER_ACCEPTED };
}

export function brnSliderAnswered<Cause>(state: Live, ask: number, cause: Cause): BrnSliderStep<Cause> {
	const asking = state.ask;
	if (asking.kind !== 'asking' || asking.ask !== ask) return brnSliderIgnored(state);
	const quiet: Live = { ...state, ask: BRN_SLIDER_QUIET };
	if (asking.canceled) return { state: quiet, commands: [], result: BRN_SLIDER_ACCEPTED };
	const { value, reason, thumbIndex, swapped } = asking;
	return {
		state: quiet,
		commands: [{ type: 'propose-change', cause, value, reason, thumbIndex, swapped }],
		result: BRN_SLIDER_ACCEPTED,
	};
}
