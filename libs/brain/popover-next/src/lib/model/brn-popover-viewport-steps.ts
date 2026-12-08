import type { BrnTriggerId } from './brn-popover-model';
import {
	type BrnPopoverViewportActivation,
	type BrnPopoverViewportCaptured,
	type BrnPopoverViewportContext,
	type BrnPopoverViewportEvent,
	type BrnPopoverViewportPayloadWait,
	type BrnPopoverViewportPoints,
	type BrnPopoverViewportPrevious,
	type BrnPopoverViewportPreviousPayload,
	type BrnPopoverViewportShown,
	type BrnPopoverViewportState,
	type BrnPopoverViewportStep,
	brnPopoverViewportActivationDirection,
} from './brn-popover-viewport';

function unchanged<Snapshot>(state: BrnPopoverViewportState<Snapshot>): BrnPopoverViewportStep<Snapshot> {
	return { state, commands: [] };
}

function startRun<Snapshot>(
	state: BrnPopoverViewportState<Snapshot>,
	previous: BrnPopoverViewportPrevious<Snapshot>,
): BrnPopoverViewportStep<Snapshot> {
	const run = state.runs + 1;
	return {
		state: { ...state, runs: run, morph: { kind: 'morphing', run, previous, phase: 'starting' } },
		commands: [{ type: 'await-frame', run }],
	};
}

function rekeyed<Snapshot>(state: BrnPopoverViewportState<Snapshot>): BrnPopoverViewportStep<Snapshot> {
	switch (state.morph.kind) {
		case 'still': {
			return unchanged(state);
		}
		case 'morphing': {
			return startRun(state, state.morph.previous);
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

function lastShown(shown: BrnPopoverViewportShown): BrnTriggerId | null {
	switch (shown.kind) {
		case 'never': {
			return null;
		}
		case 'hidden':
		case 'showing': {
			return shown.trigger;
		}
	}
}

function hide(shown: BrnPopoverViewportShown): BrnPopoverViewportShown {
	switch (shown.kind) {
		case 'never':
		case 'hidden': {
			return shown;
		}
		case 'showing': {
			return { kind: 'hidden', trigger: shown.trigger };
		}
	}
}

function morphAfterSwitch<Snapshot>(
	before: BrnPopoverViewportState<Snapshot>,
	switched: BrnPopoverViewportState<Snapshot>,
	captured: BrnPopoverViewportCaptured<Snapshot>,
	context: BrnPopoverViewportContext,
): BrnPopoverViewportStep<Snapshot> {
	switch (before.shown.kind) {
		case 'never':
		case 'hidden': {
			return rekeyed(switched);
		}
		case 'showing': {
			switch (captured.kind) {
				case 'none': {
					return rekeyed(switched);
				}
				case 'taken': {
					return startRun(
						{ ...switched, activation: activationOf(before, captured.points, context) },
						captured.previous,
					);
				}
			}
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

function triggerShown<Snapshot>(
	state: BrnPopoverViewportState<Snapshot>,
	event: Extract<BrnPopoverViewportEvent<Snapshot>, { type: 'trigger-shown' }>,
	context: BrnPopoverViewportContext,
): BrnPopoverViewportStep<Snapshot> {
	const shown: BrnPopoverViewportShown = { kind: 'showing', trigger: event.trigger };
	if (event.trigger === lastShown(state.shown)) return unchanged({ ...state, shown });
	const switched: BrnPopoverViewportState<Snapshot> = {
		...state,
		shown,
		contentKey: state.contentKey + 1,
		payload: payloadAfterSwitch(event.payload, event.previousPayload),
	};
	return morphAfterSwitch(state, switched, event.captured, context);
}

function renamed(shown: BrnPopoverViewportShown, to: BrnTriggerId): BrnPopoverViewportShown {
	switch (shown.kind) {
		case 'never': {
			return shown;
		}
		case 'hidden':
		case 'showing': {
			return { kind: shown.kind, trigger: to };
		}
	}
}

function triggerRenamed<Snapshot>(
	state: BrnPopoverViewportState<Snapshot>,
	from: BrnTriggerId,
	to: BrnTriggerId,
): BrnPopoverViewportStep<Snapshot> {
	if (lastShown(state.shown) !== from) return unchanged(state);
	return rekeyed({ ...state, shown: renamed(state.shown, to), contentKey: state.contentKey + 1 });
}

function payloadChanged<Snapshot>(
	state: BrnPopoverViewportState<Snapshot>,
	trigger: BrnTriggerId,
	payload: unknown,
): BrnPopoverViewportStep<Snapshot> {
	if (brnPopoverViewportShowing(state) !== trigger) return unchanged(state);
	switch (state.payload.kind) {
		case 'settled': {
			return unchanged(state);
		}
		case 'pending': {
			if (payload === state.payload.stale) return unchanged(state);
			return rekeyed({ ...state, contentKey: state.contentKey + 1, payload: { kind: 'settled' } });
		}
	}
}

function framePainted<Snapshot>(
	state: BrnPopoverViewportState<Snapshot>,
	run: number,
): BrnPopoverViewportStep<Snapshot> {
	switch (state.morph.kind) {
		case 'still': {
			return unchanged(state);
		}
		case 'morphing': {
			if (run !== state.morph.run || state.morph.phase !== 'starting') return unchanged(state);
			return {
				state: { ...state, morph: { ...state.morph, phase: 'ending' } },
				commands: [{ type: 'await-animations', run }],
			};
		}
	}
}

function animationsFinished<Snapshot>(
	state: BrnPopoverViewportState<Snapshot>,
	run: number,
): BrnPopoverViewportStep<Snapshot> {
	switch (state.morph.kind) {
		case 'still': {
			return unchanged(state);
		}
		case 'morphing': {
			if (run !== state.morph.run || state.morph.phase !== 'ending') return unchanged(state);
			return unchanged({ ...state, morph: { kind: 'still' } });
		}
	}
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
			return unchanged({ ...state, shown: hide(state.shown) });
		}
		case 'popup-closed': {
			return unchanged({ ...state, shown: hide(state.shown), morph: { kind: 'still' } });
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
	}
}
