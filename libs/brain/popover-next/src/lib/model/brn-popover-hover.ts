import type {
	BrnPopoverChange,
	BrnPopoverCommand,
	BrnPopoverContext,
	BrnPopoverEvent,
	BrnPopoverInput,
	BrnPopoverOwner,
	BrnPopoverState,
	BrnPopoverStep,
	BrnTriggerId,
} from './brn-popover-model';
import {
	BRN_PATIENT_CLICK_MS,
	brnHoverOwner,
	brnHoverReason,
	brnModalApplies,
	brnPendHover,
	modalOff,
	modalOn,
	ownerInput,
	ownerTrigger,
	requestClose,
	unchanged,
} from './brn-popover-steps';

type ClosedState = Extract<BrnPopoverState, { kind: 'closed' }>;
type OpenState = Extract<BrnPopoverState, { kind: 'open' }>;
export type BrnHoverEvent = Extract<
	BrnPopoverEvent,
	{ type: 'hover-enter' | 'hover-move' | 'hover-leave' | 'timer-elapsed' | 'popup-press' }
>;

const patientTimer: BrnPopoverCommand = {
	type: 'start-timer',
	timer: 'patient-click',
	ms: BRN_PATIENT_CLICK_MS,
	trigger: null,
};

function step(state: BrnPopoverState, ...commands: BrnPopoverCommand[]): BrnPopoverStep {
	return { state, commands, request: null };
}

export function brnFollowsHover(state: BrnPopoverState): boolean {
	return state.kind === 'open' && state.hover !== null && state.hover !== 'stuck' && state.hover !== 'held';
}

export function hoverWhileClosed(
	state: ClosedState,
	event: BrnHoverEvent,
	context: BrnPopoverContext,
	open: (state: ClosedState, owner: BrnPopoverOwner) => BrnPopoverStep,
): BrnPopoverStep {
	switch (event.type) {
		case 'hover-enter': {
			if (context.disabledTriggers.has(event.trigger)) return unchanged(state);
			const timer: BrnPopoverCommand = {
				type: 'start-timer',
				timer: 'hover-open',
				ms: event.delay,
				trigger: event.trigger,
			};
			return step(brnPendHover(state, event.trigger, event.focus), timer);
		}
		case 'hover-move': {
			if (state.hoverPending !== event.trigger) return unchanged(state);
			return step(state, { type: 'start-timer', timer: 'hover-open', ms: event.delay, trigger: event.trigger });
		}
		case 'hover-leave': {
			return step({ ...state, hoverPending: null }, { type: 'cancel-timer', timer: 'hover-open' });
		}
		case 'timer-elapsed': {
			const trigger: BrnTriggerId | null = event.trigger;
			if (event.timer !== 'hover-open' || trigger === null || trigger !== state.hoverPending) return unchanged(state);
			if (context.disabledTriggers.has(trigger)) return unchanged({ ...state, hoverPending: null });
			return open({ ...state, hoverPending: null }, brnHoverOwner(trigger, state.pendingFocus));
		}
		case 'popup-press': {
			return unchanged(state);
		}
	}
}

function switchTo(
	state: OpenState,
	trigger: BrnTriggerId,
	context: BrnPopoverContext,
	focus: boolean | undefined,
): BrnPopoverStep {
	const owner = brnHoverOwner(trigger, focus);
	const request: BrnPopoverChange = { open: true, reason: brnHoverReason(owner), trigger };
	if (context.controlled) return { state, commands: [], request };
	return {
		state: {
			...state,
			owner,
			switchedFrom: ownerTrigger(state.owner),
			hover: 'impatient',
			hoverPending: null,
		},
		commands: [
			...(brnModalApplies(state) ? modalOff(context) : []),
			{ type: 'cancel-timer', timer: 'hover-open' },
			{ type: 'cancel-timer', timer: 'hover-close' },
			{ type: 'start-positioning', anchor: trigger },
			patientTimer,
		],
		request,
	};
}

function enterWhileOpen(
	state: OpenState,
	event: Extract<BrnHoverEvent, { type: 'hover-enter' }>,
	context: BrnPopoverContext,
): BrnPopoverStep {
	if (event.trigger !== ownerTrigger(state.owner)) {
		if (ownerInput(state.owner) === 'touch' || context.disabledTriggers.has(event.trigger)) return unchanged(state);
		if (brnFollowsHover(state)) return switchTo(state, event.trigger, context, event.focus);
		const timer: BrnPopoverCommand = {
			type: 'start-timer',
			timer: 'hover-open',
			ms: event.delay,
			trigger: event.trigger,
		};
		return step(brnPendHover(state, event.trigger, event.focus), timer);
	}
	if (state.hover !== 'leaving') return unchanged(state);
	if (state.owner.kind === 'program') {
		return step(
			{ ...state, hover: null },
			{ type: 'cancel-timer', timer: 'hover-close' },
			...modalOn(context, state.owner, null),
		);
	}
	return step({ ...state, hover: 'impatient' }, { type: 'cancel-timer', timer: 'hover-close' }, patientTimer);
}

export function hoverWhileOpen(state: OpenState, event: BrnHoverEvent, context: BrnPopoverContext): BrnPopoverStep {
	switch (event.type) {
		case 'hover-enter': {
			return enterWhileOpen(state, event, context);
		}
		case 'hover-move': {
			return unchanged(state);
		}
		case 'hover-leave': {
			const cancelSwitch: BrnPopoverCommand = { type: 'cancel-timer', timer: 'hover-open' };
			const left = { ...state, hoverPending: null };
			const close: BrnPopoverCommand = {
				type: 'start-timer',
				timer: 'hover-close',
				ms: event.closeDelay,
				trigger: null,
			};
			if (state.hover === null && state.owner.kind === 'program' && event.from === 'trigger') {
				return step({ ...left, hover: 'leaving' }, cancelSwitch, ...modalOff(context), close);
			}
			if (state.hover !== 'impatient' && state.hover !== 'patient') return step(left, cancelSwitch);
			return step({ ...left, hover: 'leaving' }, cancelSwitch, close);
		}
		case 'timer-elapsed': {
			if (event.timer === 'hover-close') {
				return state.hover === 'leaving'
					? requestClose(state, brnHoverReason(state.owner), null, context)
					: unchanged(state);
			}
			if (event.timer === 'patient-click') {
				return state.hover === 'impatient' ? unchanged({ ...state, hover: 'patient' }) : unchanged(state);
			}
			const trigger = event.trigger;
			if (trigger === null || trigger !== state.hoverPending) return unchanged(state);
			const owned = trigger === ownerTrigger(state.owner);
			if (owned || context.disabledTriggers.has(trigger)) return unchanged({ ...state, hoverPending: null });
			return switchTo(state, trigger, context, state.pendingFocus);
		}
		case 'popup-press': {
			if (!brnFollowsHover(state)) return unchanged(state);
			return stick(state, context, null, 'held');
		}
	}
}

function stick(
	state: OpenState,
	context: BrnPopoverContext,
	input: BrnPopoverInput | null,
	hover: 'stuck' | 'held',
): BrnPopoverStep {
	return step(
		{ ...state, hover },
		{ type: 'cancel-timer', timer: 'hover-close' },
		{ type: 'cancel-timer', timer: 'patient-click' },
		...modalOn(context, state.owner, input),
	);
}

export function pressHoverOpen(state: OpenState, context: BrnPopoverContext, input: BrnPopoverInput): BrnPopoverStep {
	if (state.hover === 'patient' || state.hover === 'stuck' || state.hover === 'held')
		return requestClose(state, 'trigger-press', 'final', context);
	return stick(state, context, input, 'stuck');
}
