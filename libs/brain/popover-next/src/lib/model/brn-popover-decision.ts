import { brnCloseNumber, brnHeldClose } from './brn-popover-close-exit';
import type {
	BrnCloseExit,
	BrnPopoverChange,
	BrnPopoverCommand,
	BrnPopoverRefusal,
	BrnPopoverState,
	BrnPopoverStep,
} from './brn-popover-model';

export type BrnPropagation = 'stopped' | 'allowed';

export type BrnPopoverDecision =
	| { readonly kind: 'no-request'; readonly state: BrnPopoverState; readonly commands: readonly BrnPopoverCommand[] }
	| {
			readonly kind: 'granted';
			readonly change: BrnPopoverChange;
			readonly state: BrnPopoverState;
			readonly commands: readonly BrnPopoverCommand[];
			readonly propagation: BrnPropagation;
	  }
	| {
			readonly kind: 'refused';
			readonly requested: BrnPopoverChange;
			readonly refusal: BrnPopoverRefusal;
			readonly propagation: BrnPropagation;
	  };

export type BrnRequestAnswer =
	| { readonly kind: 'refused'; readonly propagation: BrnPropagation }
	| { readonly kind: 'allowed'; readonly exit: BrnCloseExit; readonly propagation: BrnPropagation };

export interface BrnEscapeDecision {
	readonly dismissed: boolean;
	readonly propagation: BrnPropagation;
}

function brnAnsweredState(state: BrnPopoverState, exit: BrnCloseExit): BrnPopoverState {
	const close = brnCloseNumber(state);
	switch (exit) {
		case 'unmount': {
			return state;
		}
		case 'hold': {
			return close === null ? state : brnHeldClose(state, close);
		}
	}
}

function brnAnswerHeeded(refusal: BrnPopoverRefusal, answer: BrnRequestAnswer): BrnRequestAnswer {
	if (refusal.kind !== 'not-cancelable' || answer.kind === 'allowed') return answer;
	return { kind: 'allowed', exit: 'unmount', propagation: answer.propagation };
}

export function brnPopoverDecision(
	step: BrnPopoverStep,
	answer: (request: BrnPopoverChange) => BrnRequestAnswer,
): BrnPopoverDecision {
	if (step.request === null) return { kind: 'no-request', state: step.state, commands: step.commands };
	const answered = brnAnswerHeeded(step.refused, answer(step.request));
	switch (answered.kind) {
		case 'allowed': {
			const state = brnAnsweredState(step.state, answered.exit);
			return {
				kind: 'granted',
				change: step.request,
				state,
				commands: step.commands,
				propagation: answered.propagation,
			};
		}
		case 'refused': {
			return {
				kind: 'refused',
				requested: step.request,
				refusal: step.refused,
				propagation: answered.propagation,
			};
		}
	}
}

export function brnDecisionCloses(decision: BrnPopoverDecision): boolean {
	switch (decision.kind) {
		case 'granted': {
			return !decision.change.open;
		}
		case 'no-request':
		case 'refused': {
			return false;
		}
	}
}

export function brnDecisionAwaitsOpenInput(decision: BrnPopoverDecision): boolean {
	switch (decision.kind) {
		case 'granted': {
			return !decision.change.open && decision.state.kind === 'open';
		}
		case 'no-request':
		case 'refused': {
			return false;
		}
	}
}

export function brnDecisionOpens(before: BrnPopoverState, decision: BrnPopoverDecision): boolean {
	switch (decision.kind) {
		case 'granted': {
			return decision.change.open && before.kind !== 'open';
		}
		case 'no-request':
		case 'refused': {
			return false;
		}
	}
}

export type BrnBubbleCommand = Extract<BrnPopoverCommand, { type: 'bubble' }>;

function bubbleCommands(commands: readonly BrnPopoverCommand[]): BrnBubbleCommand[] {
	return commands.filter((command): command is BrnBubbleCommand => command.type === 'bubble');
}

export function brnDecisionBubbles(decision: BrnPopoverDecision): readonly BrnBubbleCommand[] {
	switch (decision.kind) {
		case 'no-request':
		case 'granted': {
			return bubbleCommands(decision.commands);
		}
		case 'refused': {
			return decision.refusal.kind === 'step' ? bubbleCommands(decision.refusal.commands) : [];
		}
	}
}

export function brnRequestKept(decision: BrnPopoverDecision): boolean {
	return !brnDecisionCloses(decision);
}

export function brnEscapeDecision(decision: BrnPopoverDecision): BrnEscapeDecision {
	switch (decision.kind) {
		case 'no-request': {
			return { dismissed: false, propagation: 'allowed' };
		}
		case 'granted':
		case 'refused': {
			return { dismissed: brnDecisionCloses(decision), propagation: decision.propagation };
		}
	}
}

export interface BrnDecisionSteps {
	take(state: BrnPopoverState, commands: readonly BrnPopoverCommand[]): void;
	keep(): void;
	emit(open: boolean): void;
	settle(state: BrnPopoverState): void;
}

export function brnTakeDecision(decision: BrnPopoverDecision, steps: BrnDecisionSteps): void {
	switch (decision.kind) {
		case 'no-request': {
			steps.take(decision.state, decision.commands);
			steps.settle(decision.state);
			return;
		}
		case 'granted': {
			steps.take(decision.state, decision.commands);
			steps.emit(decision.change.open);
			steps.settle(decision.state);
			return;
		}
		case 'refused': {
			brnTakeRefusal(decision.refusal, steps);
			return;
		}
	}
}

function brnTakeRefusal(refusal: BrnPopoverRefusal, steps: BrnDecisionSteps): void {
	switch (refusal.kind) {
		case 'unchanged':
		case 'not-cancelable': {
			steps.keep();
			return;
		}
		case 'step': {
			steps.take(refusal.state, refusal.commands);
			steps.settle(refusal.state);
			return;
		}
	}
}
