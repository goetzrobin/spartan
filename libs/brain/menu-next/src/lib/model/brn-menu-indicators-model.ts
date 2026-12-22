export type BrnMenuIndicatorsState<Indicator> =
	{ readonly kind: 'none' } | { readonly kind: 'some'; readonly indicators: readonly [Indicator, ...Indicator[]] };

export type BrnMenuIndicatorsEvent<Indicator> =
	| { readonly type: 'indicator-added'; readonly indicator: Indicator }
	| { readonly type: 'indicator-removed'; readonly indicator: Indicator }
	| { readonly type: 'check-source-changed' };

export type BrnMenuIndicatorsOutsideEvent = never;

export interface BrnMenuIndicatorsCommand<Indicator> {
	readonly type: 'read-display';
	readonly indicators: readonly Indicator[];
}

export interface BrnMenuIndicatorsStep<Indicator> {
	readonly state: BrnMenuIndicatorsState<Indicator>;
	readonly commands: readonly BrnMenuIndicatorsCommand<Indicator>[];
	readonly result: null;
}

export const BRN_NO_MENU_INDICATORS: BrnMenuIndicatorsState<never> = { kind: 'none' };

function indicatorsOf<Indicator>(state: BrnMenuIndicatorsState<Indicator>): readonly Indicator[] {
	switch (state.kind) {
		case 'none': {
			return [];
		}
		case 'some': {
			return state.indicators;
		}
	}
}

function stateOf<Indicator>(indicators: readonly Indicator[]): BrnMenuIndicatorsState<Indicator> {
	const [first, ...rest] = indicators;
	return first === undefined ? BRN_NO_MENU_INDICATORS : { kind: 'some', indicators: [first, ...rest] };
}

function notified<Indicator>(state: BrnMenuIndicatorsState<Indicator>): BrnMenuIndicatorsStep<Indicator> {
	switch (state.kind) {
		case 'none': {
			return { state, commands: [], result: null };
		}
		case 'some': {
			return { state, commands: [{ type: 'read-display', indicators: state.indicators }], result: null };
		}
	}
}

export function nextBrnMenuIndicatorsState<Indicator>(
	state: BrnMenuIndicatorsState<Indicator>,
	event: BrnMenuIndicatorsEvent<Indicator>,
): BrnMenuIndicatorsStep<Indicator> {
	switch (event.type) {
		case 'indicator-added': {
			return { state: stateOf([...indicatorsOf(state), event.indicator]), commands: [], result: null };
		}
		case 'indicator-removed': {
			const left = indicatorsOf(state).filter((indicator) => indicator !== event.indicator);
			return { state: stateOf(left), commands: [], result: null };
		}
		case 'check-source-changed': {
			return notified(state);
		}
	}
}
