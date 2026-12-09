import { type BrnTransitionPhase, brnPx } from '@spartan-ng/brain/core';
import { commands } from 'vitest/browser';
import { type BrnTriggerId, toBrnTriggerId } from './brn-popover-model';
import {
	type BrnPopoverViewportCaptured,
	type BrnPopoverViewportContext,
	type BrnPopoverViewportEvent,
	type BrnPopoverViewportPreviousPayload,
	type BrnPopoverViewportState,
	type BrnPopoverViewportStep,
	brnPopoverViewportActivationDirection,
	brnPopoverViewportFrameEnded,
	brnPopoverViewportMorph,
	brnPopoverViewportWaitEnded,
	initialBrnPopoverViewportState,
} from './brn-popover-viewport';
import { nextBrnPopoverViewportState } from './brn-popover-viewport-steps';

type State = BrnPopoverViewportState<string>;
type Event = BrnPopoverViewportEvent<string>;

const T1 = toBrnTriggerId('t1');
const T2 = toBrnTriggerId('t2');
const T3 = toBrnTriggerId('t3');
const T9 = toBrnTriggerId('t9');
const context: BrnPopoverViewportContext = { activationTolerance: brnPx(5) };
const point = (x: number, y: number) => ({ x: brnPx(x), y: brnPx(y) });

function taken(snapshot: string, measured: boolean): BrnPopoverViewportCaptured<string> {
	return {
		kind: 'taken',
		previous: { snapshot, width: brnPx(120), height: brnPx(40) },
		points: measured ? { kind: 'measured', from: point(0, 0), to: point(190, 90) } : { kind: 'unmeasured' },
	};
}

const known = (payload: unknown): BrnPopoverViewportPreviousPayload => ({ kind: 'known', payload });

function shown(
	trigger: BrnTriggerId,
	captured: BrnPopoverViewportCaptured<string>,
	payload: unknown = `${trigger} data`,
	previousPayload: BrnPopoverViewportPreviousPayload = known('earlier data'),
): Event {
	return { type: 'trigger-shown', trigger, payload, previousPayload, captured };
}

function run(events: readonly Event[], from: State = initialBrnPopoverViewportState<string>()): State {
	let state = from;
	for (const event of events) state = nextBrnPopoverViewportState(state, event, context).state;
	return state;
}

function describeShown(state: State): string {
	switch (state.shown.kind) {
		case 'never': {
			return 'never';
		}
		case 'hidden':
		case 'showing': {
			return `${state.shown.kind}:${state.shown.trigger}`;
		}
	}
}

function describeMorph(state: State): string {
	const morph = brnPopoverViewportMorph(state);
	switch (morph.kind) {
		case 'still': {
			return 'still';
		}
		case 'morphing': {
			const { snapshot, width, height } = morph.previous;
			return `${morph.phase}#${morph.run}(${snapshot} ${width}x${height})`;
		}
	}
}

function describePayload(state: State): string {
	if (state.shown.kind === 'never' || state.shown.payload.kind === 'settled') return 'settled';
	return `pending(${String(state.shown.payload.stale)})`;
}

function describeStep(step: BrnPopoverViewportStep<string>): string {
	const { state } = step;
	const direction = state.activation.kind === 'activated' ? `"${state.activation.direction}"` : 'none';
	const commands = step.commands.map((command) => `${command.type}#${command.run}`);
	return [
		describeShown(state),
		`key ${state.contentKey}`,
		`runs ${state.runs}`,
		describePayload(state),
		describeMorph(state),
		direction,
		...commands,
	].join(' | ');
}

const onT1 = run([shown(T1, { kind: 'none' })]);
const starting = run([shown(T2, taken('T1 content', true))], onT1);
const ending = run([{ type: 'frame-painted', run: 1 }], starting);
const pendingStill = run([shown(T2, { kind: 'none' }, 'same', known('same'))], onT1);
const pendingStarting = run([shown(T2, taken('T1 content', true), 'same', known('same'))], onT1);
const pendingEnding = run([{ type: 'frame-painted', run: 1 }], pendingStarting);
const closing: Event = { type: 'popup-closing' };

const rows = {
	never: { state: initialBrnPopoverViewportState<string>(), current: T1 },
	hidden: { state: run([{ type: 'popup-closed' }], onT1), current: T1 },
	'hidden, payload pending': { state: run([{ type: 'popup-closed' }], pendingStill), current: T2 },
	'showing still': { state: onT1, current: T1 },
	'showing still, payload pending': { state: pendingStill, current: T2 },
	'showing starting': { state: starting, current: T2 },
	'showing starting, payload pending': { state: pendingStarting, current: T2 },
	'showing ending': { state: ending, current: T2 },
	'showing ending, payload pending': { state: pendingEnding, current: T2 },
	'closing starting': { state: run([closing], starting), current: T2 },
	'closing starting, payload pending': { state: run([closing], pendingStarting), current: T2 },
	'closing ending': { state: run([closing], ending), current: T2 },
	'closing ending, payload pending': { state: run([closing], pendingEnding), current: T2 },
} as const;

type Row = keyof typeof rows;

const columns = {
	'same trigger, content captured': (current: BrnTriggerId) => shown(current, taken('again', true)),
	'same trigger, payload still stale': (current: BrnTriggerId) =>
		shown(current, taken('again', true), 'same', known('same')),
	'other trigger, content and points captured': () => shown(T3, taken('shown content', true)),
	'other trigger, content captured, points not measured': () => shown(T3, taken('shown content', false)),
	'other trigger, nothing captured': () => shown(T3, { kind: 'none' }),
	'other trigger, payload not changed yet': () => shown(T3, taken('shown content', true), 'same', known('same')),
	'other trigger, null payload, previous trigger gone': () =>
		shown(T3, taken('shown content', true), null, { kind: 'unknown' }),
	'other trigger, null payload after a null payload': () => shown(T3, taken('shown content', true), null, known(null)),
	'shown trigger renamed': (current: BrnTriggerId): Event => ({ type: 'trigger-renamed', from: current, to: T9 }),
	'another trigger renamed': (): Event => ({ type: 'trigger-renamed', from: T3, to: T9 }),
	'owner lost': (): Event => ({ type: 'owner-lost' }),
	'popup closing': (): Event => closing,
	'popup closed': (): Event => ({ type: 'popup-closed' }),
	'payload changed to the stale value': (current: BrnTriggerId): Event => ({
		type: 'payload-changed',
		trigger: current,
		payload: 'same',
	}),
	'payload arrived': (current: BrnTriggerId): Event => ({
		type: 'payload-changed',
		trigger: current,
		payload: 'arrived',
	}),
	'payload changed on another trigger': (): Event => ({ type: 'payload-changed', trigger: T3, payload: 'arrived' }),
	'frame painted for run 1': (): Event => ({ type: 'frame-painted', run: 1 }),
	'frame painted for a stale run': (): Event => ({ type: 'frame-painted', run: 0 }),
	'animations finished for run 1': (): Event => ({ type: 'animations-finished', run: 1 }),
	'animations finished for a stale run': (): Event => ({ type: 'animations-finished', run: 0 }),
	'animations interrupted for run 1': (): Event => ({ type: 'animations-interrupted', run: 1 }),
	'animations interrupted for a stale run': (): Event => ({ type: 'animations-interrupted', run: 0 }),
} as const;

type Column = keyof typeof columns;

const table: { readonly [R in Row]: { readonly [C in Column]: string } } = {
	never: {
		'same trigger, payload still stale': 'showing:t1 | key 1 | runs 0 | pending(same) | still | none',
		'same trigger, content captured': 'showing:t1 | key 1 | runs 0 | settled | still | none',
		'other trigger, content and points captured': 'showing:t3 | key 1 | runs 0 | settled | still | none',
		'other trigger, content captured, points not measured': 'showing:t3 | key 1 | runs 0 | settled | still | none',
		'other trigger, nothing captured': 'showing:t3 | key 1 | runs 0 | settled | still | none',
		'other trigger, payload not changed yet': 'showing:t3 | key 1 | runs 0 | pending(same) | still | none',
		'other trigger, null payload, previous trigger gone': 'showing:t3 | key 1 | runs 0 | settled | still | none',
		'other trigger, null payload after a null payload': 'showing:t3 | key 1 | runs 0 | pending(null) | still | none',
		'shown trigger renamed': 'never | key 0 | runs 0 | settled | still | none',
		'another trigger renamed': 'never | key 0 | runs 0 | settled | still | none',
		'owner lost': 'never | key 0 | runs 0 | settled | still | none',
		'popup closing': 'never | key 0 | runs 0 | settled | still | none',
		'popup closed': 'never | key 0 | runs 0 | settled | still | none',
		'payload changed to the stale value': 'never | key 0 | runs 0 | settled | still | none',
		'payload arrived': 'never | key 0 | runs 0 | settled | still | none',
		'payload changed on another trigger': 'never | key 0 | runs 0 | settled | still | none',
		'frame painted for run 1': 'never | key 0 | runs 0 | settled | still | none',
		'frame painted for a stale run': 'never | key 0 | runs 0 | settled | still | none',
		'animations finished for run 1': 'never | key 0 | runs 0 | settled | still | none',
		'animations finished for a stale run': 'never | key 0 | runs 0 | settled | still | none',
		'animations interrupted for run 1': 'never | key 0 | runs 0 | settled | still | none',
		'animations interrupted for a stale run': 'never | key 0 | runs 0 | settled | still | none',
	},
	hidden: {
		'same trigger, payload still stale': 'showing:t1 | key 1 | runs 0 | settled | still | none',
		'same trigger, content captured': 'showing:t1 | key 1 | runs 0 | settled | still | none',
		'other trigger, content and points captured': 'showing:t3 | key 2 | runs 0 | settled | still | none',
		'other trigger, content captured, points not measured': 'showing:t3 | key 2 | runs 0 | settled | still | none',
		'other trigger, nothing captured': 'showing:t3 | key 2 | runs 0 | settled | still | none',
		'other trigger, payload not changed yet': 'showing:t3 | key 2 | runs 0 | pending(same) | still | none',
		'other trigger, null payload, previous trigger gone': 'showing:t3 | key 2 | runs 0 | settled | still | none',
		'other trigger, null payload after a null payload': 'showing:t3 | key 2 | runs 0 | pending(null) | still | none',
		'shown trigger renamed': 'hidden:t9 | key 2 | runs 0 | settled | still | none',
		'another trigger renamed': 'hidden:t1 | key 1 | runs 0 | settled | still | none',
		'owner lost': 'hidden:t1 | key 1 | runs 0 | settled | still | none',
		'popup closing': 'hidden:t1 | key 1 | runs 0 | settled | still | none',
		'popup closed': 'hidden:t1 | key 1 | runs 0 | settled | still | none',
		'payload changed to the stale value': 'hidden:t1 | key 1 | runs 0 | settled | still | none',
		'payload arrived': 'hidden:t1 | key 1 | runs 0 | settled | still | none',
		'payload changed on another trigger': 'hidden:t1 | key 1 | runs 0 | settled | still | none',
		'frame painted for run 1': 'hidden:t1 | key 1 | runs 0 | settled | still | none',
		'frame painted for a stale run': 'hidden:t1 | key 1 | runs 0 | settled | still | none',
		'animations finished for run 1': 'hidden:t1 | key 1 | runs 0 | settled | still | none',
		'animations finished for a stale run': 'hidden:t1 | key 1 | runs 0 | settled | still | none',
		'animations interrupted for run 1': 'hidden:t1 | key 1 | runs 0 | settled | still | none',
		'animations interrupted for a stale run': 'hidden:t1 | key 1 | runs 0 | settled | still | none',
	},
	'hidden, payload pending': {
		'same trigger, payload still stale': 'showing:t2 | key 2 | runs 0 | pending(same) | still | none',
		'same trigger, content captured': 'showing:t2 | key 2 | runs 0 | settled | still | none',
		'other trigger, content and points captured': 'showing:t3 | key 3 | runs 0 | settled | still | none',
		'other trigger, content captured, points not measured': 'showing:t3 | key 3 | runs 0 | settled | still | none',
		'other trigger, nothing captured': 'showing:t3 | key 3 | runs 0 | settled | still | none',
		'other trigger, payload not changed yet': 'showing:t3 | key 3 | runs 0 | pending(same) | still | none',
		'other trigger, null payload, previous trigger gone': 'showing:t3 | key 3 | runs 0 | settled | still | none',
		'other trigger, null payload after a null payload': 'showing:t3 | key 3 | runs 0 | pending(null) | still | none',
		'shown trigger renamed': 'hidden:t9 | key 3 | runs 0 | pending(same) | still | none',
		'another trigger renamed': 'hidden:t2 | key 2 | runs 0 | pending(same) | still | none',
		'owner lost': 'hidden:t2 | key 2 | runs 0 | pending(same) | still | none',
		'popup closing': 'hidden:t2 | key 2 | runs 0 | pending(same) | still | none',
		'popup closed': 'hidden:t2 | key 2 | runs 0 | pending(same) | still | none',
		'payload changed to the stale value': 'hidden:t2 | key 2 | runs 0 | pending(same) | still | none',
		'payload arrived': 'hidden:t2 | key 2 | runs 0 | pending(same) | still | none',
		'payload changed on another trigger': 'hidden:t2 | key 2 | runs 0 | pending(same) | still | none',
		'frame painted for run 1': 'hidden:t2 | key 2 | runs 0 | pending(same) | still | none',
		'frame painted for a stale run': 'hidden:t2 | key 2 | runs 0 | pending(same) | still | none',
		'animations finished for run 1': 'hidden:t2 | key 2 | runs 0 | pending(same) | still | none',
		'animations finished for a stale run': 'hidden:t2 | key 2 | runs 0 | pending(same) | still | none',
		'animations interrupted for run 1': 'hidden:t2 | key 2 | runs 0 | pending(same) | still | none',
		'animations interrupted for a stale run': 'hidden:t2 | key 2 | runs 0 | pending(same) | still | none',
	},
	'showing still': {
		'same trigger, payload still stale': 'showing:t1 | key 1 | runs 0 | settled | still | none',
		'same trigger, content captured': 'showing:t1 | key 1 | runs 0 | settled | still | none',
		'other trigger, content and points captured':
			'showing:t3 | key 2 | runs 1 | settled | starting#1(shown content 120x40) | "right down" | await-frame#1',
		'other trigger, content captured, points not measured':
			'showing:t3 | key 2 | runs 1 | settled | starting#1(shown content 120x40) | none | await-frame#1',
		'other trigger, nothing captured': 'showing:t3 | key 2 | runs 0 | settled | still | none',
		'other trigger, payload not changed yet':
			'showing:t3 | key 2 | runs 1 | pending(same) | starting#1(shown content 120x40) | "right down" | await-frame#1',
		'other trigger, null payload, previous trigger gone':
			'showing:t3 | key 2 | runs 1 | settled | starting#1(shown content 120x40) | "right down" | await-frame#1',
		'other trigger, null payload after a null payload':
			'showing:t3 | key 2 | runs 1 | pending(null) | starting#1(shown content 120x40) | "right down" | await-frame#1',
		'shown trigger renamed': 'showing:t9 | key 2 | runs 0 | settled | still | none',
		'another trigger renamed': 'showing:t1 | key 1 | runs 0 | settled | still | none',
		'owner lost': 'showing:t1 | key 1 | runs 0 | settled | still | none',
		'popup closing': 'hidden:t1 | key 1 | runs 0 | settled | still | none',
		'popup closed': 'hidden:t1 | key 1 | runs 0 | settled | still | none',
		'payload changed to the stale value': 'showing:t1 | key 1 | runs 0 | settled | still | none',
		'payload arrived': 'showing:t1 | key 1 | runs 0 | settled | still | none',
		'payload changed on another trigger': 'showing:t1 | key 1 | runs 0 | settled | still | none',
		'frame painted for run 1': 'showing:t1 | key 1 | runs 0 | settled | still | none',
		'frame painted for a stale run': 'showing:t1 | key 1 | runs 0 | settled | still | none',
		'animations finished for run 1': 'showing:t1 | key 1 | runs 0 | settled | still | none',
		'animations finished for a stale run': 'showing:t1 | key 1 | runs 0 | settled | still | none',
		'animations interrupted for run 1': 'showing:t1 | key 1 | runs 0 | settled | still | none',
		'animations interrupted for a stale run': 'showing:t1 | key 1 | runs 0 | settled | still | none',
	},
	'showing still, payload pending': {
		'same trigger, payload still stale': 'showing:t2 | key 2 | runs 0 | pending(same) | still | none',
		'same trigger, content captured': 'showing:t2 | key 2 | runs 0 | settled | still | none',
		'other trigger, content and points captured':
			'showing:t3 | key 3 | runs 1 | settled | starting#1(shown content 120x40) | "right down" | await-frame#1',
		'other trigger, content captured, points not measured':
			'showing:t3 | key 3 | runs 1 | settled | starting#1(shown content 120x40) | none | await-frame#1',
		'other trigger, nothing captured': 'showing:t3 | key 3 | runs 0 | settled | still | none',
		'other trigger, payload not changed yet':
			'showing:t3 | key 3 | runs 1 | pending(same) | starting#1(shown content 120x40) | "right down" | await-frame#1',
		'other trigger, null payload, previous trigger gone':
			'showing:t3 | key 3 | runs 1 | settled | starting#1(shown content 120x40) | "right down" | await-frame#1',
		'other trigger, null payload after a null payload':
			'showing:t3 | key 3 | runs 1 | pending(null) | starting#1(shown content 120x40) | "right down" | await-frame#1',
		'shown trigger renamed': 'showing:t9 | key 3 | runs 0 | pending(same) | still | none',
		'another trigger renamed': 'showing:t2 | key 2 | runs 0 | pending(same) | still | none',
		'owner lost': 'showing:t2 | key 2 | runs 0 | pending(same) | still | none',
		'popup closing': 'hidden:t2 | key 2 | runs 0 | pending(same) | still | none',
		'popup closed': 'hidden:t2 | key 2 | runs 0 | pending(same) | still | none',
		'payload changed to the stale value': 'showing:t2 | key 2 | runs 0 | pending(same) | still | none',
		'payload arrived': 'showing:t2 | key 3 | runs 0 | settled | still | none',
		'payload changed on another trigger': 'showing:t2 | key 2 | runs 0 | pending(same) | still | none',
		'frame painted for run 1': 'showing:t2 | key 2 | runs 0 | pending(same) | still | none',
		'frame painted for a stale run': 'showing:t2 | key 2 | runs 0 | pending(same) | still | none',
		'animations finished for run 1': 'showing:t2 | key 2 | runs 0 | pending(same) | still | none',
		'animations finished for a stale run': 'showing:t2 | key 2 | runs 0 | pending(same) | still | none',
		'animations interrupted for run 1': 'showing:t2 | key 2 | runs 0 | pending(same) | still | none',
		'animations interrupted for a stale run': 'showing:t2 | key 2 | runs 0 | pending(same) | still | none',
	},
	'showing starting': {
		'same trigger, payload still stale':
			'showing:t2 | key 2 | runs 1 | settled | starting#1(T1 content 120x40) | "right down"',
		'same trigger, content captured':
			'showing:t2 | key 2 | runs 1 | settled | starting#1(T1 content 120x40) | "right down"',
		'other trigger, content and points captured':
			'showing:t3 | key 3 | runs 2 | settled | starting#2(shown content 120x40) | "right down" | await-frame#2',
		'other trigger, content captured, points not measured':
			'showing:t3 | key 3 | runs 2 | settled | starting#2(shown content 120x40) | "right down" | await-frame#2',
		'other trigger, nothing captured':
			'showing:t3 | key 3 | runs 2 | settled | starting#2(T1 content 120x40) | "right down" | await-frame#2',
		'other trigger, payload not changed yet':
			'showing:t3 | key 3 | runs 2 | pending(same) | starting#2(shown content 120x40) | "right down" | await-frame#2',
		'other trigger, null payload, previous trigger gone':
			'showing:t3 | key 3 | runs 2 | settled | starting#2(shown content 120x40) | "right down" | await-frame#2',
		'other trigger, null payload after a null payload':
			'showing:t3 | key 3 | runs 2 | pending(null) | starting#2(shown content 120x40) | "right down" | await-frame#2',
		'shown trigger renamed':
			'showing:t9 | key 3 | runs 2 | settled | starting#2(T1 content 120x40) | "right down" | await-frame#2',
		'another trigger renamed': 'showing:t2 | key 2 | runs 1 | settled | starting#1(T1 content 120x40) | "right down"',
		'owner lost': 'showing:t2 | key 2 | runs 1 | settled | starting#1(T1 content 120x40) | "right down"',
		'popup closing': 'hidden:t2 | key 2 | runs 1 | settled | starting#1(T1 content 120x40) | "right down"',
		'popup closed': 'hidden:t2 | key 2 | runs 1 | settled | still | "right down"',
		'payload changed to the stale value':
			'showing:t2 | key 2 | runs 1 | settled | starting#1(T1 content 120x40) | "right down"',
		'payload arrived': 'showing:t2 | key 2 | runs 1 | settled | starting#1(T1 content 120x40) | "right down"',
		'payload changed on another trigger':
			'showing:t2 | key 2 | runs 1 | settled | starting#1(T1 content 120x40) | "right down"',
		'frame painted for run 1':
			'showing:t2 | key 2 | runs 1 | settled | ending#1(T1 content 120x40) | "right down" | await-animations#1',
		'frame painted for a stale run':
			'showing:t2 | key 2 | runs 1 | settled | starting#1(T1 content 120x40) | "right down"',
		'animations finished for run 1':
			'showing:t2 | key 2 | runs 1 | settled | starting#1(T1 content 120x40) | "right down"',
		'animations finished for a stale run':
			'showing:t2 | key 2 | runs 1 | settled | starting#1(T1 content 120x40) | "right down"',
		'animations interrupted for run 1':
			'showing:t2 | key 2 | runs 1 | settled | starting#1(T1 content 120x40) | "right down"',
		'animations interrupted for a stale run':
			'showing:t2 | key 2 | runs 1 | settled | starting#1(T1 content 120x40) | "right down"',
	},
	'showing starting, payload pending': {
		'same trigger, payload still stale':
			'showing:t2 | key 2 | runs 1 | pending(same) | starting#1(T1 content 120x40) | "right down"',
		'same trigger, content captured':
			'showing:t2 | key 2 | runs 1 | settled | starting#1(T1 content 120x40) | "right down"',
		'other trigger, content and points captured':
			'showing:t3 | key 3 | runs 2 | settled | starting#2(shown content 120x40) | "right down" | await-frame#2',
		'other trigger, content captured, points not measured':
			'showing:t3 | key 3 | runs 2 | settled | starting#2(shown content 120x40) | "right down" | await-frame#2',
		'other trigger, nothing captured':
			'showing:t3 | key 3 | runs 2 | settled | starting#2(T1 content 120x40) | "right down" | await-frame#2',
		'other trigger, payload not changed yet':
			'showing:t3 | key 3 | runs 2 | pending(same) | starting#2(shown content 120x40) | "right down" | await-frame#2',
		'other trigger, null payload, previous trigger gone':
			'showing:t3 | key 3 | runs 2 | settled | starting#2(shown content 120x40) | "right down" | await-frame#2',
		'other trigger, null payload after a null payload':
			'showing:t3 | key 3 | runs 2 | pending(null) | starting#2(shown content 120x40) | "right down" | await-frame#2',
		'shown trigger renamed':
			'showing:t9 | key 3 | runs 2 | pending(same) | starting#2(T1 content 120x40) | "right down" | await-frame#2',
		'another trigger renamed':
			'showing:t2 | key 2 | runs 1 | pending(same) | starting#1(T1 content 120x40) | "right down"',
		'owner lost': 'showing:t2 | key 2 | runs 1 | pending(same) | starting#1(T1 content 120x40) | "right down"',
		'popup closing': 'hidden:t2 | key 2 | runs 1 | pending(same) | starting#1(T1 content 120x40) | "right down"',
		'popup closed': 'hidden:t2 | key 2 | runs 1 | pending(same) | still | "right down"',
		'payload changed to the stale value':
			'showing:t2 | key 2 | runs 1 | pending(same) | starting#1(T1 content 120x40) | "right down"',
		'payload arrived':
			'showing:t2 | key 3 | runs 2 | settled | starting#2(T1 content 120x40) | "right down" | await-frame#2',
		'payload changed on another trigger':
			'showing:t2 | key 2 | runs 1 | pending(same) | starting#1(T1 content 120x40) | "right down"',
		'frame painted for run 1':
			'showing:t2 | key 2 | runs 1 | pending(same) | ending#1(T1 content 120x40) | "right down" | await-animations#1',
		'frame painted for a stale run':
			'showing:t2 | key 2 | runs 1 | pending(same) | starting#1(T1 content 120x40) | "right down"',
		'animations finished for run 1':
			'showing:t2 | key 2 | runs 1 | pending(same) | starting#1(T1 content 120x40) | "right down"',
		'animations finished for a stale run':
			'showing:t2 | key 2 | runs 1 | pending(same) | starting#1(T1 content 120x40) | "right down"',
		'animations interrupted for run 1':
			'showing:t2 | key 2 | runs 1 | pending(same) | starting#1(T1 content 120x40) | "right down"',
		'animations interrupted for a stale run':
			'showing:t2 | key 2 | runs 1 | pending(same) | starting#1(T1 content 120x40) | "right down"',
	},
	'showing ending': {
		'same trigger, payload still stale':
			'showing:t2 | key 2 | runs 1 | settled | ending#1(T1 content 120x40) | "right down"',
		'same trigger, content captured':
			'showing:t2 | key 2 | runs 1 | settled | ending#1(T1 content 120x40) | "right down"',
		'other trigger, content and points captured':
			'showing:t3 | key 3 | runs 2 | settled | starting#2(shown content 120x40) | "right down" | await-frame#2',
		'other trigger, content captured, points not measured':
			'showing:t3 | key 3 | runs 2 | settled | starting#2(shown content 120x40) | "right down" | await-frame#2',
		'other trigger, nothing captured':
			'showing:t3 | key 3 | runs 2 | settled | starting#2(T1 content 120x40) | "right down" | await-frame#2',
		'other trigger, payload not changed yet':
			'showing:t3 | key 3 | runs 2 | pending(same) | starting#2(shown content 120x40) | "right down" | await-frame#2',
		'other trigger, null payload, previous trigger gone':
			'showing:t3 | key 3 | runs 2 | settled | starting#2(shown content 120x40) | "right down" | await-frame#2',
		'other trigger, null payload after a null payload':
			'showing:t3 | key 3 | runs 2 | pending(null) | starting#2(shown content 120x40) | "right down" | await-frame#2',
		'shown trigger renamed':
			'showing:t9 | key 3 | runs 2 | settled | starting#2(T1 content 120x40) | "right down" | await-frame#2',
		'another trigger renamed': 'showing:t2 | key 2 | runs 1 | settled | ending#1(T1 content 120x40) | "right down"',
		'owner lost': 'showing:t2 | key 2 | runs 1 | settled | ending#1(T1 content 120x40) | "right down"',
		'popup closing': 'hidden:t2 | key 2 | runs 1 | settled | ending#1(T1 content 120x40) | "right down"',
		'popup closed': 'hidden:t2 | key 2 | runs 1 | settled | still | "right down"',
		'payload changed to the stale value':
			'showing:t2 | key 2 | runs 1 | settled | ending#1(T1 content 120x40) | "right down"',
		'payload arrived': 'showing:t2 | key 2 | runs 1 | settled | ending#1(T1 content 120x40) | "right down"',
		'payload changed on another trigger':
			'showing:t2 | key 2 | runs 1 | settled | ending#1(T1 content 120x40) | "right down"',
		'frame painted for run 1': 'showing:t2 | key 2 | runs 1 | settled | ending#1(T1 content 120x40) | "right down"',
		'frame painted for a stale run':
			'showing:t2 | key 2 | runs 1 | settled | ending#1(T1 content 120x40) | "right down"',
		'animations finished for run 1': 'showing:t2 | key 2 | runs 1 | settled | still | "right down"',
		'animations finished for a stale run':
			'showing:t2 | key 2 | runs 1 | settled | ending#1(T1 content 120x40) | "right down"',
		'animations interrupted for run 1':
			'showing:t2 | key 2 | runs 1 | settled | ending#1(T1 content 120x40) | "right down" | await-animations#1',
		'animations interrupted for a stale run':
			'showing:t2 | key 2 | runs 1 | settled | ending#1(T1 content 120x40) | "right down"',
	},
	'showing ending, payload pending': {
		'same trigger, payload still stale':
			'showing:t2 | key 2 | runs 1 | pending(same) | ending#1(T1 content 120x40) | "right down"',
		'same trigger, content captured':
			'showing:t2 | key 2 | runs 1 | settled | ending#1(T1 content 120x40) | "right down"',
		'other trigger, content and points captured':
			'showing:t3 | key 3 | runs 2 | settled | starting#2(shown content 120x40) | "right down" | await-frame#2',
		'other trigger, content captured, points not measured':
			'showing:t3 | key 3 | runs 2 | settled | starting#2(shown content 120x40) | "right down" | await-frame#2',
		'other trigger, nothing captured':
			'showing:t3 | key 3 | runs 2 | settled | starting#2(T1 content 120x40) | "right down" | await-frame#2',
		'other trigger, payload not changed yet':
			'showing:t3 | key 3 | runs 2 | pending(same) | starting#2(shown content 120x40) | "right down" | await-frame#2',
		'other trigger, null payload, previous trigger gone':
			'showing:t3 | key 3 | runs 2 | settled | starting#2(shown content 120x40) | "right down" | await-frame#2',
		'other trigger, null payload after a null payload':
			'showing:t3 | key 3 | runs 2 | pending(null) | starting#2(shown content 120x40) | "right down" | await-frame#2',
		'shown trigger renamed':
			'showing:t9 | key 3 | runs 2 | pending(same) | starting#2(T1 content 120x40) | "right down" | await-frame#2',
		'another trigger renamed':
			'showing:t2 | key 2 | runs 1 | pending(same) | ending#1(T1 content 120x40) | "right down"',
		'owner lost': 'showing:t2 | key 2 | runs 1 | pending(same) | ending#1(T1 content 120x40) | "right down"',
		'popup closing': 'hidden:t2 | key 2 | runs 1 | pending(same) | ending#1(T1 content 120x40) | "right down"',
		'popup closed': 'hidden:t2 | key 2 | runs 1 | pending(same) | still | "right down"',
		'payload changed to the stale value':
			'showing:t2 | key 2 | runs 1 | pending(same) | ending#1(T1 content 120x40) | "right down"',
		'payload arrived':
			'showing:t2 | key 3 | runs 2 | settled | starting#2(T1 content 120x40) | "right down" | await-frame#2',
		'payload changed on another trigger':
			'showing:t2 | key 2 | runs 1 | pending(same) | ending#1(T1 content 120x40) | "right down"',
		'frame painted for run 1':
			'showing:t2 | key 2 | runs 1 | pending(same) | ending#1(T1 content 120x40) | "right down"',
		'frame painted for a stale run':
			'showing:t2 | key 2 | runs 1 | pending(same) | ending#1(T1 content 120x40) | "right down"',
		'animations finished for run 1': 'showing:t2 | key 2 | runs 1 | pending(same) | still | "right down"',
		'animations finished for a stale run':
			'showing:t2 | key 2 | runs 1 | pending(same) | ending#1(T1 content 120x40) | "right down"',
		'animations interrupted for run 1':
			'showing:t2 | key 2 | runs 1 | pending(same) | ending#1(T1 content 120x40) | "right down" | await-animations#1',
		'animations interrupted for a stale run':
			'showing:t2 | key 2 | runs 1 | pending(same) | ending#1(T1 content 120x40) | "right down"',
	},
	'closing starting': {
		'same trigger, payload still stale':
			'showing:t2 | key 2 | runs 1 | settled | starting#1(T1 content 120x40) | "right down"',
		'same trigger, content captured':
			'showing:t2 | key 2 | runs 1 | settled | starting#1(T1 content 120x40) | "right down"',
		'other trigger, content and points captured':
			'showing:t3 | key 3 | runs 2 | settled | starting#2(T1 content 120x40) | "right down" | await-frame#2',
		'other trigger, content captured, points not measured':
			'showing:t3 | key 3 | runs 2 | settled | starting#2(T1 content 120x40) | "right down" | await-frame#2',
		'other trigger, nothing captured':
			'showing:t3 | key 3 | runs 2 | settled | starting#2(T1 content 120x40) | "right down" | await-frame#2',
		'other trigger, payload not changed yet':
			'showing:t3 | key 3 | runs 2 | pending(same) | starting#2(T1 content 120x40) | "right down" | await-frame#2',
		'other trigger, null payload, previous trigger gone':
			'showing:t3 | key 3 | runs 2 | settled | starting#2(T1 content 120x40) | "right down" | await-frame#2',
		'other trigger, null payload after a null payload':
			'showing:t3 | key 3 | runs 2 | pending(null) | starting#2(T1 content 120x40) | "right down" | await-frame#2',
		'shown trigger renamed':
			'hidden:t9 | key 3 | runs 2 | settled | starting#2(T1 content 120x40) | "right down" | await-frame#2',
		'another trigger renamed': 'hidden:t2 | key 2 | runs 1 | settled | starting#1(T1 content 120x40) | "right down"',
		'owner lost': 'hidden:t2 | key 2 | runs 1 | settled | starting#1(T1 content 120x40) | "right down"',
		'popup closing': 'hidden:t2 | key 2 | runs 1 | settled | starting#1(T1 content 120x40) | "right down"',
		'popup closed': 'hidden:t2 | key 2 | runs 1 | settled | still | "right down"',
		'payload changed to the stale value':
			'hidden:t2 | key 2 | runs 1 | settled | starting#1(T1 content 120x40) | "right down"',
		'payload arrived': 'hidden:t2 | key 2 | runs 1 | settled | starting#1(T1 content 120x40) | "right down"',
		'payload changed on another trigger':
			'hidden:t2 | key 2 | runs 1 | settled | starting#1(T1 content 120x40) | "right down"',
		'frame painted for run 1':
			'hidden:t2 | key 2 | runs 1 | settled | ending#1(T1 content 120x40) | "right down" | await-animations#1',
		'frame painted for a stale run':
			'hidden:t2 | key 2 | runs 1 | settled | starting#1(T1 content 120x40) | "right down"',
		'animations finished for run 1':
			'hidden:t2 | key 2 | runs 1 | settled | starting#1(T1 content 120x40) | "right down"',
		'animations finished for a stale run':
			'hidden:t2 | key 2 | runs 1 | settled | starting#1(T1 content 120x40) | "right down"',
		'animations interrupted for run 1':
			'hidden:t2 | key 2 | runs 1 | settled | starting#1(T1 content 120x40) | "right down"',
		'animations interrupted for a stale run':
			'hidden:t2 | key 2 | runs 1 | settled | starting#1(T1 content 120x40) | "right down"',
	},
	'closing starting, payload pending': {
		'same trigger, payload still stale':
			'showing:t2 | key 2 | runs 1 | pending(same) | starting#1(T1 content 120x40) | "right down"',
		'same trigger, content captured':
			'showing:t2 | key 2 | runs 1 | settled | starting#1(T1 content 120x40) | "right down"',
		'other trigger, content and points captured':
			'showing:t3 | key 3 | runs 2 | settled | starting#2(T1 content 120x40) | "right down" | await-frame#2',
		'other trigger, content captured, points not measured':
			'showing:t3 | key 3 | runs 2 | settled | starting#2(T1 content 120x40) | "right down" | await-frame#2',
		'other trigger, nothing captured':
			'showing:t3 | key 3 | runs 2 | settled | starting#2(T1 content 120x40) | "right down" | await-frame#2',
		'other trigger, payload not changed yet':
			'showing:t3 | key 3 | runs 2 | pending(same) | starting#2(T1 content 120x40) | "right down" | await-frame#2',
		'other trigger, null payload, previous trigger gone':
			'showing:t3 | key 3 | runs 2 | settled | starting#2(T1 content 120x40) | "right down" | await-frame#2',
		'other trigger, null payload after a null payload':
			'showing:t3 | key 3 | runs 2 | pending(null) | starting#2(T1 content 120x40) | "right down" | await-frame#2',
		'shown trigger renamed':
			'hidden:t9 | key 3 | runs 2 | pending(same) | starting#2(T1 content 120x40) | "right down" | await-frame#2',
		'another trigger renamed':
			'hidden:t2 | key 2 | runs 1 | pending(same) | starting#1(T1 content 120x40) | "right down"',
		'owner lost': 'hidden:t2 | key 2 | runs 1 | pending(same) | starting#1(T1 content 120x40) | "right down"',
		'popup closing': 'hidden:t2 | key 2 | runs 1 | pending(same) | starting#1(T1 content 120x40) | "right down"',
		'popup closed': 'hidden:t2 | key 2 | runs 1 | pending(same) | still | "right down"',
		'payload changed to the stale value':
			'hidden:t2 | key 2 | runs 1 | pending(same) | starting#1(T1 content 120x40) | "right down"',
		'payload arrived': 'hidden:t2 | key 2 | runs 1 | pending(same) | starting#1(T1 content 120x40) | "right down"',
		'payload changed on another trigger':
			'hidden:t2 | key 2 | runs 1 | pending(same) | starting#1(T1 content 120x40) | "right down"',
		'frame painted for run 1':
			'hidden:t2 | key 2 | runs 1 | pending(same) | ending#1(T1 content 120x40) | "right down" | await-animations#1',
		'frame painted for a stale run':
			'hidden:t2 | key 2 | runs 1 | pending(same) | starting#1(T1 content 120x40) | "right down"',
		'animations finished for run 1':
			'hidden:t2 | key 2 | runs 1 | pending(same) | starting#1(T1 content 120x40) | "right down"',
		'animations finished for a stale run':
			'hidden:t2 | key 2 | runs 1 | pending(same) | starting#1(T1 content 120x40) | "right down"',
		'animations interrupted for run 1':
			'hidden:t2 | key 2 | runs 1 | pending(same) | starting#1(T1 content 120x40) | "right down"',
		'animations interrupted for a stale run':
			'hidden:t2 | key 2 | runs 1 | pending(same) | starting#1(T1 content 120x40) | "right down"',
	},
	'closing ending': {
		'same trigger, payload still stale':
			'showing:t2 | key 2 | runs 1 | settled | ending#1(T1 content 120x40) | "right down"',
		'same trigger, content captured':
			'showing:t2 | key 2 | runs 1 | settled | ending#1(T1 content 120x40) | "right down"',
		'other trigger, content and points captured':
			'showing:t3 | key 3 | runs 2 | settled | starting#2(T1 content 120x40) | "right down" | await-frame#2',
		'other trigger, content captured, points not measured':
			'showing:t3 | key 3 | runs 2 | settled | starting#2(T1 content 120x40) | "right down" | await-frame#2',
		'other trigger, nothing captured':
			'showing:t3 | key 3 | runs 2 | settled | starting#2(T1 content 120x40) | "right down" | await-frame#2',
		'other trigger, payload not changed yet':
			'showing:t3 | key 3 | runs 2 | pending(same) | starting#2(T1 content 120x40) | "right down" | await-frame#2',
		'other trigger, null payload, previous trigger gone':
			'showing:t3 | key 3 | runs 2 | settled | starting#2(T1 content 120x40) | "right down" | await-frame#2',
		'other trigger, null payload after a null payload':
			'showing:t3 | key 3 | runs 2 | pending(null) | starting#2(T1 content 120x40) | "right down" | await-frame#2',
		'shown trigger renamed':
			'hidden:t9 | key 3 | runs 2 | settled | starting#2(T1 content 120x40) | "right down" | await-frame#2',
		'another trigger renamed': 'hidden:t2 | key 2 | runs 1 | settled | ending#1(T1 content 120x40) | "right down"',
		'owner lost': 'hidden:t2 | key 2 | runs 1 | settled | ending#1(T1 content 120x40) | "right down"',
		'popup closing': 'hidden:t2 | key 2 | runs 1 | settled | ending#1(T1 content 120x40) | "right down"',
		'popup closed': 'hidden:t2 | key 2 | runs 1 | settled | still | "right down"',
		'payload changed to the stale value':
			'hidden:t2 | key 2 | runs 1 | settled | ending#1(T1 content 120x40) | "right down"',
		'payload arrived': 'hidden:t2 | key 2 | runs 1 | settled | ending#1(T1 content 120x40) | "right down"',
		'payload changed on another trigger':
			'hidden:t2 | key 2 | runs 1 | settled | ending#1(T1 content 120x40) | "right down"',
		'frame painted for run 1': 'hidden:t2 | key 2 | runs 1 | settled | ending#1(T1 content 120x40) | "right down"',
		'frame painted for a stale run':
			'hidden:t2 | key 2 | runs 1 | settled | ending#1(T1 content 120x40) | "right down"',
		'animations finished for run 1': 'hidden:t2 | key 2 | runs 1 | settled | still | "right down"',
		'animations finished for a stale run':
			'hidden:t2 | key 2 | runs 1 | settled | ending#1(T1 content 120x40) | "right down"',
		'animations interrupted for run 1':
			'hidden:t2 | key 2 | runs 1 | settled | ending#1(T1 content 120x40) | "right down" | await-animations#1',
		'animations interrupted for a stale run':
			'hidden:t2 | key 2 | runs 1 | settled | ending#1(T1 content 120x40) | "right down"',
	},
	'closing ending, payload pending': {
		'same trigger, payload still stale':
			'showing:t2 | key 2 | runs 1 | pending(same) | ending#1(T1 content 120x40) | "right down"',
		'same trigger, content captured':
			'showing:t2 | key 2 | runs 1 | settled | ending#1(T1 content 120x40) | "right down"',
		'other trigger, content and points captured':
			'showing:t3 | key 3 | runs 2 | settled | starting#2(T1 content 120x40) | "right down" | await-frame#2',
		'other trigger, content captured, points not measured':
			'showing:t3 | key 3 | runs 2 | settled | starting#2(T1 content 120x40) | "right down" | await-frame#2',
		'other trigger, nothing captured':
			'showing:t3 | key 3 | runs 2 | settled | starting#2(T1 content 120x40) | "right down" | await-frame#2',
		'other trigger, payload not changed yet':
			'showing:t3 | key 3 | runs 2 | pending(same) | starting#2(T1 content 120x40) | "right down" | await-frame#2',
		'other trigger, null payload, previous trigger gone':
			'showing:t3 | key 3 | runs 2 | settled | starting#2(T1 content 120x40) | "right down" | await-frame#2',
		'other trigger, null payload after a null payload':
			'showing:t3 | key 3 | runs 2 | pending(null) | starting#2(T1 content 120x40) | "right down" | await-frame#2',
		'shown trigger renamed':
			'hidden:t9 | key 3 | runs 2 | pending(same) | starting#2(T1 content 120x40) | "right down" | await-frame#2',
		'another trigger renamed':
			'hidden:t2 | key 2 | runs 1 | pending(same) | ending#1(T1 content 120x40) | "right down"',
		'owner lost': 'hidden:t2 | key 2 | runs 1 | pending(same) | ending#1(T1 content 120x40) | "right down"',
		'popup closing': 'hidden:t2 | key 2 | runs 1 | pending(same) | ending#1(T1 content 120x40) | "right down"',
		'popup closed': 'hidden:t2 | key 2 | runs 1 | pending(same) | still | "right down"',
		'payload changed to the stale value':
			'hidden:t2 | key 2 | runs 1 | pending(same) | ending#1(T1 content 120x40) | "right down"',
		'payload arrived': 'hidden:t2 | key 2 | runs 1 | pending(same) | ending#1(T1 content 120x40) | "right down"',
		'payload changed on another trigger':
			'hidden:t2 | key 2 | runs 1 | pending(same) | ending#1(T1 content 120x40) | "right down"',
		'frame painted for run 1':
			'hidden:t2 | key 2 | runs 1 | pending(same) | ending#1(T1 content 120x40) | "right down"',
		'frame painted for a stale run':
			'hidden:t2 | key 2 | runs 1 | pending(same) | ending#1(T1 content 120x40) | "right down"',
		'animations finished for run 1': 'hidden:t2 | key 2 | runs 1 | pending(same) | still | "right down"',
		'animations finished for a stale run':
			'hidden:t2 | key 2 | runs 1 | pending(same) | ending#1(T1 content 120x40) | "right down"',
		'animations interrupted for run 1':
			'hidden:t2 | key 2 | runs 1 | pending(same) | ending#1(T1 content 120x40) | "right down" | await-animations#1',
		'animations interrupted for a stale run':
			'hidden:t2 | key 2 | runs 1 | pending(same) | ending#1(T1 content 120x40) | "right down"',
	},
};

describe('brnPopoverViewport model', () => {
	describe.each(Object.keys(rows) as Row[])('from %s', (row) => {
		it('decides every column, and no other', () => {
			expect(Object.keys(table[row]).sort()).toEqual(Object.keys(columns).sort());
		});

		it.each(Object.keys(columns) as Column[])('%s gives the listed state and commands', (column) => {
			const { state, current } = rows[row];
			const step = nextBrnPopoverViewportState(state, columns[column](current), context);
			expect(describeStep(step)).toEqual(table[row][column]);
		});
	});

	it('remounts once for a late payload, and not again when the payload changes back', () => {
		const arrived = run([{ type: 'payload-changed', trigger: T2, payload: 'arrived' }], pendingStill);
		const back = run([{ type: 'payload-changed', trigger: T2, payload: 'same' }], arrived);
		expect([pendingStill.contentKey, arrived.contentKey, back.contentKey]).toEqual([2, 3, 3]);
	});

	it('reopens on the same trigger with the payload it carries, so a payload that came while closed does not remount later', () => {
		const closed = run([closing, { type: 'popup-closed' }], pendingStill);
		const ignored = run([{ type: 'payload-changed', trigger: T2, payload: 'arrived' }], closed);
		const reopened = run([shown(T2, { kind: 'none' }, 'arrived', known('arrived'))], ignored);
		const later = run([{ type: 'payload-changed', trigger: T2, payload: 'edited' }], reopened);
		expect([closed, ignored, reopened, later].map((state) => describeStep({ state, commands: [] }))).toEqual([
			'hidden:t2 | key 2 | runs 0 | pending(same) | still | none',
			'hidden:t2 | key 2 | runs 0 | pending(same) | still | none',
			'showing:t2 | key 2 | runs 0 | settled | still | none',
			'showing:t2 | key 2 | runs 0 | settled | still | none',
		]);
	});

	it('names the direction with the tolerance it is given', () => {
		const five = brnPx(5);
		expect(brnPopoverViewportActivationDirection(point(0, 0), point(5, -5), five)).toBe(' ');
		expect(brnPopoverViewportActivationDirection(point(0, 0), point(6, -6), five)).toBe('right up');
		expect(brnPopoverViewportActivationDirection(point(10, 10), point(0, 20), five)).toBe('left down');
		expect(brnPopoverViewportActivationDirection(point(0, 0), point(6, -6), brnPx(10))).toBe(' ');
	});
});

type Seen = Exclude<State['shown'], { readonly kind: 'never' }>;
type Combination = 'never' | `${Seen['kind']}/${'still' | BrnTransitionPhase}/${Seen['payload']['kind']}`;

function combinationOf(state: State): Combination {
	const shown = state.shown;
	if (shown.kind === 'never') return 'never';
	const phase = shown.morph.kind === 'morphing' ? shown.morph.phase : 'still';
	return `${shown.kind}/${phase}/${shown.payload.kind}`;
}

function literalsOf(source: string, union: string): string[] {
	const start = source.indexOf(`export type ${union}`);
	const block = source.slice(start, source.indexOf(';\n\n', start));
	return [...block.matchAll(/'([^']+)'/g)].map((match) => match[1] ?? '');
}

describe('brnPopoverViewport model table', () => {
	let shownKinds: string[] = [];
	let payloadKinds: string[] = [];
	let phases: string[] = [];
	let eventTypes: string[] = [];

	beforeAll(async () => {
		const model = await commands.readFile('popover-next/src/lib/model/brn-popover-viewport.ts');
		const core = await commands.readFile('core/src/helpers/transition-vocabulary.ts');
		shownKinds = [...new Set(literalsOf(model, 'BrnPopoverViewportShown').filter((kind) => kind !== 'kind'))];
		payloadKinds = literalsOf(model, 'BrnPopoverViewportPayloadWait');
		phases = literalsOf(core, 'BrnTransitionPhase');
		const events = model.slice(model.indexOf('export type BrnPopoverViewportEvent'));
		eventTypes = [
			...events.slice(0, events.indexOf('export type BrnPopoverViewportCommand')).matchAll(/type: '([^']+)'/g),
		].map((match) => match[1] ?? '');
	});

	it('has a column for every declared BrnPopoverViewportEvent type, and no other type', () => {
		const sent = Object.values(columns).map((column) => column(T1).type);
		expect([...new Set(sent)].sort()).toEqual([...new Set(eventTypes)].sort());
	});

	it('has a row for never and for every shown x morph x payload combination the state type can hold', () => {
		const seen = shownKinds.filter((shown) => shown !== 'never');
		const all = [
			'never',
			...seen.flatMap((shown) =>
				['still', ...phases].flatMap((phase) => payloadKinds.map((payload) => `${shown}/${phase}/${payload}`)),
			),
		];
		const covered = (Object.keys(rows) as Row[]).map((row) => combinationOf(rows[row].state));
		expect([...covered].sort()).toEqual(all.sort());
		expect(new Set(covered).size).toBe(covered.length);
	});
});

describe('brnPopoverViewportWaitEnded', () => {
	it('turns the end of an animation wait into the event for its run, by outcome', () => {
		expect(brnPopoverViewportWaitEnded<string>(3, 'completed')).toEqual({ type: 'animations-finished', run: 3 });
		expect(brnPopoverViewportWaitEnded<string>(4, 'interrupted')).toEqual({ type: 'animations-interrupted', run: 4 });
		expect(brnPopoverViewportWaitEnded<string>(5, 'refused')).toEqual({ type: 'animations-finished', run: 5 });
	});

	it('settles at once when no frame can be awaited: a refused frame wait moves on as a painted frame', () => {
		expect(brnPopoverViewportFrameEnded<string>(1, 'refused')).toEqual({ type: 'frame-painted', run: 1 });
		expect(run([brnPopoverViewportFrameEnded<string>(1, 'refused')], starting)).toEqual(ending);
	});
});
