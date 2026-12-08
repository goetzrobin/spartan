import type { BrnTriggerId } from './brn-popover-model';
import {
	type BrnPopoverViewportActivation,
	type BrnPopoverViewportContext,
	type BrnPopoverViewportEvent,
	type BrnPopoverViewportMorph,
	type BrnPopoverViewportPayloadWait,
	type BrnPopoverViewportPoints,
	type BrnPopoverViewportPrevious,
	type BrnPopoverViewportPreviousPayload,
	type BrnPopoverViewportSeen,
	type BrnPopoverViewportState,
	type BrnPopoverViewportStep,
	brnPopoverViewportActivationDirection,
} from './brn-popover-viewport';

type BrnTriggerShown<Snapshot> = Extract<BrnPopoverViewportEvent<Snapshot>, { type: 'trigger-shown' }>;

function unchanged<Snapshot>(state: BrnPopoverViewportState<Snapshot>): BrnPopoverViewportStep<Snapshot> {
	return { state, commands: [] };
}

function seenOf<Snapshot>(state: BrnPopoverViewportState<Snapshot>): BrnPopoverViewportSeen<Snapshot> | null {
	switch (state.shown.kind) {
		case 'never': {
			return null;
		}
		case 'hidden':
		case 'showing': {
			return state.shown;
		}
	}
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

function activationOf<Snapshot>(
	state: BrnPopoverViewportState<Snapshot>,
	points: BrnPopoverViewportPoints,
	context: BrnPopoverViewportContext,
): BrnPopoverViewportActivation {
	switch (points.kind) {
		case 'unmeasured': {
			return state.activation;
		}
		case 'measured': {
			return {
				kind: 'activated',
				direction: brnPopoverViewportActivationDirection(points.from, points.to, context.activationTolerance),
			};
		}
	}
}

export function brnPopoverViewportShowing(state: BrnPopoverViewportState<unknown>): BrnTriggerId | null {
	switch (state.shown.kind) {
		case 'never':
		case 'hidden': {
			return null;
		}
		case 'showing': {
			return state.shown.trigger;
		}
	}
}

function payloadAfterSwitch(
	payload: unknown,
	previous: BrnPopoverViewportPreviousPayload,
): BrnPopoverViewportPayloadWait {
	switch (previous.kind) {
		case 'unknown': {
			return { kind: 'settled' };
		}
		case 'known': {
			return payload === previous.payload ? { kind: 'pending', stale: payload } : { kind: 'settled' };
		}
	}
}

function payloadOnReturn(wait: BrnPopoverViewportPayloadWait, payload: unknown): BrnPopoverViewportPayloadWait {
	switch (wait.kind) {
		case 'settled': {
			return wait;
		}
		case 'pending': {
			return payload === wait.stale ? wait : { kind: 'settled' };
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
		payload: payloadAfterSwitch(event.payload, event.previousPayload),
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
						{ ...next, activation: activationOf(state, event.captured.points, context) },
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
					payload: payloadAfterSwitch(event.payload, event.previousPayload),
					morph: { kind: 'still' },
				},
			});
		}
		case 'hidden':
		case 'showing': {
			if (event.trigger !== seen.trigger) return switchedFrom(state, seen, event, context);
			return unchanged({
				...state,
				shown: { ...seen, kind: 'showing', payload: payloadOnReturn(seen.payload, event.payload) },
			});
		}
	}
}

function triggerRenamed<Snapshot>(
	state: BrnPopoverViewportState<Snapshot>,
	from: BrnTriggerId,
	to: BrnTriggerId,
): BrnPopoverViewportStep<Snapshot> {
	const seen = seenOf(state);
	if (seen?.trigger !== from) return unchanged(state);
	return rekeyed({ ...state, contentKey: state.contentKey + 1 }, { ...seen, trigger: to });
}

function payloadChanged<Snapshot>(
	state: BrnPopoverViewportState<Snapshot>,
	trigger: BrnTriggerId,
	payload: unknown,
): BrnPopoverViewportStep<Snapshot> {
	const seen = state.shown;
	if (seen.kind !== 'showing' || seen.trigger !== trigger) return unchanged(state);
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

function hiddenState<Snapshot>(state: BrnPopoverViewportState<Snapshot>): BrnPopoverViewportState<Snapshot> {
	const seen = seenOf(state);
	return seen === null ? state : { ...state, shown: { ...seen, kind: 'hidden' } };
}

function stilled<Snapshot>(state: BrnPopoverViewportState<Snapshot>): BrnPopoverViewportState<Snapshot> {
	const seen = seenOf(state);
	return seen === null ? state : withMorph(state, seen, { kind: 'still' });
}

function framePainted<Snapshot>(
	state: BrnPopoverViewportState<Snapshot>,
	run: number,
): BrnPopoverViewportStep<Snapshot> {
	const seen = seenOf(state);
	if (seen === null || seen.morph.kind === 'still') return unchanged(state);
	if (run !== seen.morph.run || seen.morph.phase !== 'starting') return unchanged(state);
	return {
		state: withMorph(state, seen, { ...seen.morph, phase: 'ending' }),
		commands: [{ type: 'await-animations', run }],
	};
}

function animationsFinished<Snapshot>(
	state: BrnPopoverViewportState<Snapshot>,
	run: number,
): BrnPopoverViewportStep<Snapshot> {
	const seen = seenOf(state);
	if (seen === null || seen.morph.kind === 'still') return unchanged(state);
	if (run !== seen.morph.run || seen.morph.phase !== 'ending') return unchanged(state);
	return unchanged(stilled(state));
}

function animationsInterrupted<Snapshot>(
	state: BrnPopoverViewportState<Snapshot>,
	run: number,
): BrnPopoverViewportStep<Snapshot> {
	const seen = seenOf(state);
	if (seen === null || seen.morph.kind === 'still') return unchanged(state);
	if (run !== seen.morph.run || seen.morph.phase !== 'ending') return unchanged(state);
	return { state, commands: [{ type: 'await-animations', run }] };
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
			return unchanged(hiddenState(state));
		}
		case 'popup-closed': {
			return unchanged(stilled(hiddenState(state)));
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
