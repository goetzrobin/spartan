import type { BrnTimeOutcomes } from '@spartan-ng/brain/core';
import { brnCollapsibleShared } from './brn-collapsible-derived';
import type {
	BrnCollapsibleAnimationsWait,
	BrnCollapsibleAnyWait,
	BrnCollapsibleEvent,
	BrnCollapsibleExtent,
	BrnCollapsibleLive,
	BrnCollapsibleMeasurement,
	BrnCollapsibleSize,
	BrnCollapsibleStep,
	BrnCollapsibleWait,
} from './brn-collapsible-model';
import { BRN_COLLAPSIBLE_AUTO } from './brn-collapsible-model';
import { brnCollapsibleKept, brnCollapsibleRested, brnRestoreCommands } from './brn-collapsible-moves';

type Live<P, R, S> = BrnCollapsibleLive<P, R, S>;
type Step<P, R, S> = BrnCollapsibleStep<P, R, S>;

function measured(size: BrnCollapsibleSize): BrnCollapsibleExtent {
	return { kind: 'measured', size };
}

function empty(size: BrnCollapsibleSize): boolean {
	return size.width <= 0 && size.height <= 0;
}

export function brnCollapsiblePanelMeasured<P, R, S>(
	state: Live<P, R, S>,
	panel: P,
	change: number,
	measurement: BrnCollapsibleMeasurement,
): Step<P, R, S> {
	const written = measurement.override === null ? measurement.held : [...measurement.held, measurement.override];
	const discarded: Step<P, R, S> = {
		state,
		commands: written.length > 0 ? [{ type: 'restore-styles', panel, styles: written }] : [],
	};
	if (state.change !== change || state.panel.kind !== 'attached' || state.panel.panel !== panel) return discarded;
	const shared = brnCollapsibleShared(state);
	switch (state.kind) {
		case 'opening': {
			const natural = { kind: 'measured', size: measurement.size } as const;
			if (state.instant || measurement.motion === 'none') {
				return {
					state: {
						...shared,
						natural,
						kind: 'settling',
						extent: measured(measurement.size),
						held: measurement.override === null ? [] : [measurement.override],
					},
					commands: [
						...brnRestoreCommands(state, measurement.held),
						{ type: 'await-animations', wait: { kind: 'entered', change } },
					],
				};
			}
			return {
				state: {
					...shared,
					natural,
					kind: 'entering',
					extent: measured(measurement.size),
					held: measurement.held,
				},
				commands: [{ type: 'await-frame', wait: { kind: 'opening-frame', change } }],
			};
		}
		case 'closing': {
			if (measurement.motion === 'none' || empty(measurement.size)) {
				return brnCollapsibleRested(state, measurement.motion);
			}
			return {
				state: {
					...shared,
					kind: 'leaving',
					extent: measured(measurement.size),
					motion: measurement.motion,
					starting: state.starting,
				},
				commands: [{ type: 'await-frame', wait: { kind: 'closing-frame', change } }],
			};
		}
		case 'closed':
		case 'entering':
		case 'settling':
		case 'open':
		case 'leaving':
		case 'ending': {
			return discarded;
		}
	}
}

export function brnCollapsiblePanelMissing<P, R, S>(state: Live<P, R, S>, change: number): Step<P, R, S> {
	if (state.change !== change) return brnCollapsibleKept(state);
	switch (state.kind) {
		case 'opening': {
			if (state.instant) {
				return {
					state: { ...brnCollapsibleShared(state), kind: 'settling', extent: BRN_COLLAPSIBLE_AUTO, held: [] },
					commands: [{ type: 'await-animations', wait: { kind: 'entered', change } }],
				};
			}
			return {
				state: { ...brnCollapsibleShared(state), kind: 'entering', extent: BRN_COLLAPSIBLE_AUTO, held: [] },
				commands: [{ type: 'await-frame', wait: { kind: 'opening-frame', change } }],
			};
		}
		case 'closing': {
			return {
				state: {
					...brnCollapsibleShared(state),
					kind: 'leaving',
					extent: state.extent,
					motion: 'unknown',
					starting: state.starting,
				},
				commands: [{ type: 'await-frame', wait: { kind: 'closing-frame', change } }],
			};
		}
		case 'closed':
		case 'entering':
		case 'settling':
		case 'open':
		case 'leaving':
		case 'ending': {
			return brnCollapsibleKept(state);
		}
	}
}

export function brnCollapsibleWaitEnded<P, R, S>(state: Live<P, R, S>, wait: BrnCollapsibleAnyWait): Step<P, R, S> {
	if (state.change !== wait.change) return brnCollapsibleKept(state);
	const change = state.change;
	const shared = brnCollapsibleShared(state);
	switch (wait.kind) {
		case 'opening-frame': {
			if (state.kind !== 'entering') return brnCollapsibleKept(state);
			return {
				state: { ...shared, kind: 'settling', extent: state.extent, held: [] },
				commands: [
					...brnRestoreCommands(state, state.held),
					{ type: 'await-animations', wait: { kind: 'entered', change } },
				],
			};
		}
		case 'entered': {
			if (state.kind !== 'settling') return brnCollapsibleKept(state);
			return {
				state: { ...shared, kind: 'open', mountAnimation: 'allowed', held: state.held },
				commands: state.panel.kind === 'attached' ? [{ type: 'measure-natural', panel: state.panel.panel }] : [],
			};
		}
		case 'closing-frame': {
			if (state.kind !== 'leaving') return brnCollapsibleKept(state);
			return {
				state: { ...shared, kind: 'ending', extent: state.extent, motion: state.motion, step: 'painting' },
				commands: [
					...(state.panel.kind === 'attached' ? [{ type: 'commit-size', panel: state.panel.panel } as const] : []),
					{ type: 'await-frame', wait: { kind: 'ending-frame', change } },
				],
			};
		}
		case 'ending-frame': {
			if (state.kind !== 'ending' || state.step !== 'painting') return brnCollapsibleKept(state);
			return {
				state: { ...state, step: 'animating' },
				commands: [{ type: 'await-animations', wait: { kind: 'exited', change } }],
			};
		}
		case 'exited': {
			if (state.kind !== 'ending' || state.step !== 'animating') return brnCollapsibleKept(state);
			return brnCollapsibleRested(state, state.motion);
		}
		case 'reveal-decision': {
			if (state.kind !== 'closed' || state.reveal.kind !== 'deciding') return brnCollapsibleKept(state);
			return {
				state: { ...state, reveal: { kind: 'reverting', startingStyle: state.reveal.startingStyle } },
				commands: [{ type: 'await-frame', wait: { kind: 'reveal-revert', change } }],
			};
		}
		case 'reveal-revert': {
			if (state.kind !== 'closed' || state.reveal.kind !== 'reverting') return brnCollapsibleKept(state);
			return {
				state: { ...state, reveal: { kind: 'none' } },
				commands:
					state.panel.kind === 'attached'
						? [
								{
									type: 'rehide-panel',
									panel: state.panel.panel,
									startingStyle: state.reveal.startingStyle === 'dropped',
								},
							]
						: [],
			};
		}
	}
}

export function brnCollapsibleWaitInterrupted<P, R, S>(
	state: Live<P, R, S>,
	wait: BrnCollapsibleWait<BrnCollapsibleAnimationsWait>,
): Step<P, R, S> {
	if (state.change !== wait.change) return brnCollapsibleKept(state);
	const entering = wait.kind === 'entered' && state.kind === 'settling';
	const exiting = wait.kind === 'exited' && state.kind === 'ending' && state.step === 'animating';
	return entering || exiting ? { state, commands: [{ type: 'await-animations', wait }] } : brnCollapsibleKept(state);
}

export function brnCollapsibleContentChanged<P, R, S>(state: Live<P, R, S>, panel: P): Step<P, R, S> {
	if (state.kind !== 'open' || state.panel.kind !== 'attached' || state.panel.panel !== panel) {
		return brnCollapsibleKept(state);
	}
	return { state, commands: [{ type: 'measure-natural', panel: state.panel.panel }] };
}

export function brnCollapsibleNaturalMeasured<P, R, S>(
	state: Live<P, R, S>,
	panel: P,
	size: BrnCollapsibleSize,
): Step<P, R, S> {
	if (state.kind !== 'open' || state.panel.kind !== 'attached' || state.panel.panel !== panel) {
		return brnCollapsibleKept(state);
	}
	return { state: { ...state, natural: { kind: 'measured', size } }, commands: [] };
}

export type BrnCollapsibleWaitEnd =
	| {
			readonly command: 'after-animations';
			readonly token: BrnCollapsibleWait<BrnCollapsibleAnimationsWait>;
			readonly outcome: BrnTimeOutcomes['after-animations'];
	  }
	| {
			readonly command: 'after-frame';
			readonly token: BrnCollapsibleAnyWait;
			readonly outcome: BrnTimeOutcomes['after-frame'];
	  }
	| {
			readonly command: 'after-delay';
			readonly token: BrnCollapsibleAnyWait;
			readonly outcome: BrnTimeOutcomes['after-delay'];
	  };

export function brnCollapsibleWaitEndEvent(
	ended: BrnCollapsibleWaitEnd,
): Extract<BrnCollapsibleEvent<never, never, never>, { readonly type: 'wait-ended' | 'wait-interrupted' }> {
	switch (ended.outcome) {
		case 'completed':
		case 'refused': {
			return { type: 'wait-ended', wait: ended.token };
		}
		case 'interrupted': {
			return { type: 'wait-interrupted', wait: ended.token };
		}
	}
}
