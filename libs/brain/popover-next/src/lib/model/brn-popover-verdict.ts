import type { BrnPopoverChange, BrnPopoverContext, BrnPopoverEvent, BrnPopoverStep } from './brn-popover-model';
import { nextBrnPopoverState } from './brn-popover-transition';

export type BrnChangeVerdict = 'allow' | 'cancel' | 'hold';

export type BrnChangeAnswer = 'none' | 'cancel' | 'hold';

export interface BrnPendingChange {
	readonly request: BrnPopoverChange;
	readonly answer: BrnChangeAnswer;
}

export type BrnChangeEvent =
	| { type: 'asked'; request: BrnPopoverChange }
	| { type: 'cancel'; request: BrnPopoverChange }
	| { type: 'hold'; request: BrnPopoverChange }
	| { type: 'decided'; request: BrnPopoverChange };

export interface BrnChangeStep {
	readonly pending: readonly BrnPendingChange[];
	readonly verdict: BrnChangeVerdict;
	readonly event: BrnPopoverEvent | null;
}

function verdictOf(answer: BrnChangeAnswer): BrnChangeVerdict {
	switch (answer) {
		case 'none': {
			return 'allow';
		}
		case 'cancel':
		case 'hold': {
			return answer;
		}
	}
}

function answered(
	pending: readonly BrnPendingChange[],
	found: BrnPendingChange,
	answer: BrnChangeAnswer,
): BrnChangeStep {
	const next = pending.map((entry) => (entry === found ? { ...found, answer } : entry));
	return { pending: next, verdict: 'allow', event: null };
}

export function nextBrnChange(pending: readonly BrnPendingChange[], event: BrnChangeEvent): BrnChangeStep {
	const found = pending.find((entry) => entry.request === event.request);
	const same: BrnChangeStep = { pending, verdict: 'allow', event: null };
	switch (event.type) {
		case 'asked': {
			return { ...same, pending: [...pending, { request: event.request, answer: 'none' }] };
		}
		case 'cancel': {
			return found === undefined ? same : answered(pending, found, 'cancel');
		}
		case 'hold': {
			if (event.request.open) return same;
			if (found === undefined) return { ...same, event: { type: 'hold', change: event.request } };
			return found.answer === 'cancel' ? same : answered(pending, found, 'hold');
		}
		case 'decided': {
			if (found === undefined) return same;
			const rest = pending.filter((entry) => entry !== found);
			return { pending: rest, verdict: verdictOf(found.answer), event: null };
		}
	}
}

export function brnThenHold(
	step: BrnPopoverStep,
	request: BrnPopoverChange,
	context: BrnPopoverContext,
): BrnPopoverStep {
	const held = nextBrnPopoverState(step.state, { type: 'hold', change: request }, context);
	return { state: held.state, commands: [...step.commands, ...held.commands], request: step.request };
}
