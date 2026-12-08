import type { BrnTriggerId } from './brn-popover-model';
import {
	type BrnPopoverViewportContext,
	type BrnPopoverViewportEvent,
	type BrnPopoverViewportMorph,
	type BrnPopoverViewportPrevious,
	type BrnPopoverViewportSeen,
	type BrnPopoverViewportState,
	type BrnPopoverViewportStep,
	brnPopoverViewportActivation,
	brnPopoverViewportPayloadAfterSwitch,
	brnPopoverViewportPayloadOnReturn,
} from './brn-popover-viewport';

type BrnTriggerShown<Snapshot> = Extract<BrnPopoverViewportEvent<Snapshot>, { type: 'trigger-shown' }>;
type BrnMorphing<Snapshot> = Extract<BrnPopoverViewportMorph<Snapshot>, { kind: 'morphing' }>;

function unchanged<Snapshot>(state: BrnPopoverViewportState<Snapshot>): BrnPopoverViewportStep<Snapshot> {
	return { state, commands: [] };
}

function whenSeen<Snapshot>(
	state: BrnPopoverViewportState<Snapshot>,
	step: (seen: BrnPopoverViewportSeen<Snapshot>) => BrnPopoverViewportStep<Snapshot>,
): BrnPopoverViewportStep<Snapshot> {
	switch (state.shown.kind) {
		case 'never': {
			return unchanged(state);
		}
		case 'hidden':
		case 'showing': {
			return step(state.shown);
		}
	}
}

function whenMorphing<Snapshot>(
	state: BrnPopoverViewportState<Snapshot>,
	run: number,
	step: (seen: BrnPopoverViewportSeen<Snapshot>, morph: BrnMorphing<Snapshot>) => BrnPopoverViewportStep<Snapshot>,
): BrnPopoverViewportStep<Snapshot> {
	return whenSeen(state, (seen) => {
		switch (seen.morph.kind) {
			case 'still': {
				return unchanged(state);
			}
			case 'morphing': {
				return run === seen.morph.run ? step(seen, seen.morph) : unchanged(state);
			}
		}
	});
}

function withMorph<Snapshot>(
	state: BrnPopoverViewportState<Snapshot>,
	seen: BrnPopoverViewportSeen<Snapshot>,
	morph: BrnPopoverViewportMorph<Snapshot>,
): BrnPopoverViewportState<Snapshot> {
	return { ...state, shown: { ...seen, morph } };
}

function startRun<Snapshot>(
	state: BrnPopoverViewportState<Snapshot>,
	seen: BrnPopoverViewportSeen<Snapshot>,
	previous: BrnPopoverViewportPrevious<Snapshot>,
): BrnPopoverViewportStep<Snapshot> {
	const run = state.runs + 1;
	return {
		state: { ...withMorph(state, seen, { kind: 'morphing', run, previous, phase: 'starting' }), runs: run },
		commands: [{ type: 'await-frame', run }],
	};
}

function rekeyed<Snapshot>(
	state: BrnPopoverViewportState<Snapshot>,
	seen: BrnPopoverViewportSeen<Snapshot>,
): BrnPopoverViewportStep<Snapshot> {
	const next = { ...state, shown: seen };
	switch (seen.morph.kind) {
		case 'still': {
			return unchanged(next);
		}
		case 'morphing': {
			return startRun(next, seen, seen.morph.previous);
		}
	}
}

function switchedFrom<Snapshot>(
	state: BrnPopoverViewportState<Snapshot>,
	seen: BrnPopoverViewportSeen<Snapshot>,
	event: BrnTriggerShown<Snapshot>,
	context: BrnPopoverViewportContext,
): BrnPopoverViewportStep<Snapshot> {
	const switched: BrnPopoverViewportSeen<Snapshot> = {
		kind: 'showing',
		trigger: event.trigger,
		payload: brnPopoverViewportPayloadAfterSwitch(event.payload, event.previousPayload),
		morph: seen.morph,
	};
	const next = { ...state, contentKey: state.contentKey + 1 };
	switch (seen.kind) {
		case 'hidden': {
			return rekeyed(next, switched);
		}
		case 'showing': {
			switch (event.captured.kind) {
				case 'none': {
					return rekeyed(next, switched);
				}
				case 'taken': {
					return startRun(
						{ ...next, activation: brnPopoverViewportActivation(state, event.captured.points, context) },
						switched,
						event.captured.previous,
					);
				}
			}
		}
	}
}

function triggerShown<Snapshot>(
	state: BrnPopoverViewportState<Snapshot>,
	event: BrnTriggerShown<Snapshot>,
	context: BrnPopoverViewportContext,
): BrnPopoverViewportStep<Snapshot> {
	const seen = state.shown;
	switch (seen.kind) {
		case 'never': {
			return unchanged({
				...state,
				contentKey: state.contentKey + 1,
				shown: {
					kind: 'showing',
					trigger: event.trigger,
					payload: brnPopoverViewportPayloadAfterSwitch(event.payload, event.previousPayload),
					morph: { kind: 'still' },
				},
			});
		}
		case 'hidden':
		case 'showing': {
			if (event.trigger !== seen.trigger) return switchedFrom(state, seen, event, context);
			return unchanged({
				...state,
				shown: { ...seen, kind: 'showing', payload: brnPopoverViewportPayloadOnReturn(seen.payload, event.payload) },
			});
		}
	}
}

function triggerRenamed<Snapshot>(
	state: BrnPopoverViewportState<Snapshot>,
	from: BrnTriggerId,
	to: BrnTriggerId,
): BrnPopoverViewportStep<Snapshot> {
	return whenSeen(state, (seen) =>
		seen.trigger === from
			? rekeyed({ ...state, contentKey: state.contentKey + 1 }, { ...seen, trigger: to })
			: unchanged(state),
	);
}

function payloadChanged<Snapshot>(
	state: BrnPopoverViewportState<Snapshot>,
	trigger: BrnTriggerId,
	payload: unknown,
): BrnPopoverViewportStep<Snapshot> {
	const seen = state.shown;
	switch (seen.kind) {
		case 'never':
		case 'hidden': {
			return unchanged(state);
		}
		case 'showing': {
			if (seen.trigger !== trigger) return unchanged(state);
			switch (seen.payload.kind) {
				case 'settled': {
					return unchanged(state);
				}
				case 'pending': {
					if (payload === seen.payload.stale) return unchanged(state);
					return rekeyed({ ...state, contentKey: state.contentKey + 1 }, { ...seen, payload: { kind: 'settled' } });
				}
			}
		}
	}
}

function hidden<Snapshot>(
	state: BrnPopoverViewportState<Snapshot>,
	morph: (seen: BrnPopoverViewportSeen<Snapshot>) => BrnPopoverViewportMorph<Snapshot>,
): BrnPopoverViewportStep<Snapshot> {
	return whenSeen(state, (seen) => unchanged({ ...state, shown: { ...seen, kind: 'hidden', morph: morph(seen) } }));
}

function framePainted<Snapshot>(
	state: BrnPopoverViewportState<Snapshot>,
	run: number,
): BrnPopoverViewportStep<Snapshot> {
	return whenMorphing(state, run, (seen, morph) => {
		switch (morph.phase) {
			case 'starting': {
				return {
					state: withMorph(state, seen, { ...morph, phase: 'ending' }),
					commands: [{ type: 'await-animations', run }],
				};
			}
			case 'ending': {
				return unchanged(state);
			}
		}
	});
}

function animationsFinished<Snapshot>(
	state: BrnPopoverViewportState<Snapshot>,
	run: number,
): BrnPopoverViewportStep<Snapshot> {
	return whenMorphing(state, run, (seen, morph) => {
		switch (morph.phase) {
			case 'starting': {
				return unchanged(state);
			}
			case 'ending': {
				return unchanged(withMorph(state, seen, { kind: 'still' }));
			}
		}
	});
}

function animationsInterrupted<Snapshot>(
	state: BrnPopoverViewportState<Snapshot>,
	run: number,
): BrnPopoverViewportStep<Snapshot> {
	return whenMorphing(state, run, (_seen, morph) => {
		switch (morph.phase) {
			case 'starting': {
				return unchanged(state);
			}
			case 'ending': {
				return { state, commands: [{ type: 'await-animations', run }] };
			}
		}
	});
}

export function nextBrnPopoverViewportState<Snapshot>(
	state: BrnPopoverViewportState<Snapshot>,
	event: BrnPopoverViewportEvent<Snapshot>,
	context: BrnPopoverViewportContext,
): BrnPopoverViewportStep<Snapshot> {
	switch (event.type) {
		case 'trigger-shown': {
			return triggerShown(state, event, context);
		}
		case 'trigger-renamed': {
			return triggerRenamed(state, event.from, event.to);
		}
		case 'owner-lost': {
			return unchanged(state);
		}
		case 'popup-closing': {
			return hidden(state, (seen) => seen.morph);
		}
		case 'popup-closed': {
			return hidden(state, () => ({ kind: 'still' }));
		}
		case 'payload-changed': {
			return payloadChanged(state, event.trigger, event.payload);
		}
		case 'frame-painted': {
			return framePainted(state, event.run);
		}
		case 'animations-finished': {
			return animationsFinished(state, event.run);
		}
		case 'animations-interrupted': {
			return animationsInterrupted(state, event.run);
		}
	}
}
