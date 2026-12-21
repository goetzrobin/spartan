import { brnCarriedExit } from './brn-popover-close-answer';
import type {
	BrnCloseFocus,
	BrnCloseRequest,
	BrnDismissal,
	BrnHoverEndReason,
	BrnPopoverChange,
	BrnPopoverChangeReason,
	BrnPopoverCommand,
	BrnPopoverContext,
	BrnPopoverRefusal,
	BrnPopoverState,
	BrnPopoverStep,
} from './brn-popover-model';
import { BRN_BY_REQUEST, ownerTrigger } from './brn-popover-owner';
import type { BrnDecidedClose } from './brn-popover-request-model';
import { closeFrom } from './brn-popover-steps';

type OpenState = Extract<BrnPopoverState, { kind: 'open' }>;

export interface BrnCloseStay {
	readonly state: OpenState;
	readonly commands: readonly BrnPopoverCommand[];
}

interface BrnIssuedClose {
	readonly number: number;
	readonly asking: OpenState;
	readonly refused: BrnPopoverRefusal;
}

function issueClose(asking: OpenState, stay: BrnCloseStay): BrnIssuedClose {
	const number = asking.closes + 1;
	return {
		number,
		asking: { ...asking, closes: number },
		refused: { kind: 'step', state: { ...stay.state, closes: number }, commands: stay.commands },
	};
}

function allowedSoFar(state: OpenState): readonly number[] {
	return state.closeRequested === null ? [] : state.closeRequested.allowed;
}

export function requestCloseFor(
	state: OpenState,
	asked: Omit<BrnCloseRequest, 'exit' | 'allowed'>,
	context: BrnPopoverContext,
	stay: BrnCloseStay,
): BrnPopoverStep {
	const issued = issueClose(state, stay);
	const close: Omit<BrnDecidedClose, 'end'> = {
		...asked,
		exit: brnCarriedExit(state.closeRequested),
		allowed: [...allowedSoFar(state), issued.number],
	};
	const request: BrnPopoverChange = { open: false, reason: close.reason, trigger: ownerTrigger(state.owner) };
	if (context.controlled) {
		return { state: { ...issued.asking, closeRequested: close }, commands: [], request, refused: issued.refused };
	}
	return {
		...closeFrom(issued.asking, { ...close, end: 'closed' }, context, request),
		request,
		refused: issued.refused,
	};
}

export function closeWithoutAsking(
	state: OpenState,
	asked: Omit<BrnDecidedClose, 'exit' | 'allowed'>,
	context: BrnPopoverContext,
): BrnPopoverStep {
	const { asking, number } = issueClose(state, staying(state));
	const exit = brnCarriedExit(state.closeRequested);
	const step = closeFrom(asking, { ...asked, exit, allowed: [...allowedSoFar(state), number] }, context, null);
	const change: BrnPopoverChange = { open: false, reason: asked.reason, trigger: ownerTrigger(state.owner) };
	return { ...step, commands: [...step.commands, { type: 'report-after-render', change, close: number }] };
}

export function staying(state: OpenState): BrnCloseStay {
	return { state, commands: [] };
}

export function requestClose(
	state: OpenState,
	reason: Exclude<BrnPopoverChangeReason, 'trigger-press'>,
	focus: BrnCloseFocus,
	context: BrnPopoverContext,
): BrnPopoverStep {
	return requestCloseFor(state, { reason, focus, cause: 'dismissed', by: BRN_BY_REQUEST }, context, staying(state));
}

export function requestHoverClose(
	state: OpenState,
	reason: BrnHoverEndReason,
	context: BrnPopoverContext,
): BrnPopoverStep {
	return requestCloseFor(
		state,
		{ reason, focus: null, cause: 'hover-ended', by: BRN_BY_REQUEST },
		context,
		staying(state),
	);
}

export function requestDismiss(
	state: OpenState,
	reason: BrnDismissal | 'none',
	context: BrnPopoverContext,
): BrnPopoverStep {
	return requestDismissOr(state, reason, context, staying(state));
}

export function requestDismissOr(
	state: OpenState,
	reason: BrnDismissal | 'none',
	context: BrnPopoverContext,
	stay: BrnCloseStay,
): BrnPopoverStep {
	return requestCloseFor(state, { reason, focus: null, cause: 'dismissed', by: BRN_BY_REQUEST }, context, stay);
}
