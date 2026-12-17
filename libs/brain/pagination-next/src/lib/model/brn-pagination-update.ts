import type {
	BrnPaginationCommand,
	BrnPaginationContext,
	BrnPaginationEvent,
	BrnPaginationResult,
	BrnPaginationState,
	BrnPaginationStep,
} from './brn-pagination-model';
import {
	brnPaginationControlDisabled,
	brnPaginationEdgeBlocked,
	brnPaginationEdgeTarget,
	brnPaginationInRange,
} from './brn-pagination-views';

type Live<Target> = Extract<BrnPaginationState<Target>, { readonly kind: 'live' }>;

const IGNORED: BrnPaginationResult = { decision: 'ignored' };
const ACCEPTED: BrnPaginationResult = { decision: 'accepted' };
const PROPOSED: BrnPaginationResult = { decision: 'proposed' };

function stay<Cause, Target>(state: BrnPaginationState<Target>): BrnPaginationStep<Cause, Target> {
	return { state, commands: [], result: IGNORED };
}

function propose<Cause, Target>(
	state: Live<Target>,
	page: number,
	cause: Cause | null,
	context: BrnPaginationContext,
): BrnPaginationStep<Cause, Target> {
	if (page === context.page || !brnPaginationInRange(page, state.pageCount)) return stay(state);
	return { state, commands: [{ type: 'propose-page', page, cause }], result: PROPOSED };
}

function requested<Cause, Target>(
	state: Live<Target>,
	page: number,
	cause: Cause,
	disabled: boolean,
	context: BrnPaginationContext,
): BrnPaginationStep<Cause, Target> {
	return disabled ? stay(state) : propose(state, page, cause, context);
}

function keepFocus<Cause, Target>(state: Live<Target>): BrnPaginationStep<Cause, Target> {
	switch (state.focus.kind) {
		case 'outside': {
			return stay(state);
		}
		case 'inside': {
			const commands: readonly BrnPaginationCommand<Cause, Target>[] = [
				{ type: 'keep-focus', target: state.focus.target },
			];
			return { state, commands, result: ACCEPTED };
		}
	}
}

function pageCountChanged<Cause, Target>(state: Live<Target>, pageCount: number): BrnPaginationStep<Cause, Target> {
	if (state.pageCount === pageCount) return stay(state);
	const next: Live<Target> = { ...state, pageCount };
	return { ...keepFocus<Cause, Target>(next), result: ACCEPTED };
}

function focusEntered<Cause, Target>(state: Live<Target>, target: Target): BrnPaginationStep<Cause, Target> {
	switch (state.focus.kind) {
		case 'inside': {
			if (state.focus.target === target) return stay(state);
			return { state: { ...state, focus: { kind: 'inside', target } }, commands: [], result: ACCEPTED };
		}
		case 'outside': {
			return { state: { ...state, focus: { kind: 'inside', target } }, commands: [], result: ACCEPTED };
		}
	}
}

function controlAdded<Cause, Target>(state: Live<Target>, control: Target): BrnPaginationStep<Cause, Target> {
	if (state.controls.includes(control)) return stay(state);
	return { state: { ...state, controls: [...state.controls, control] }, commands: [], result: ACCEPTED };
}

function controlRemoved<Cause, Target>(state: Live<Target>, control: Target): BrnPaginationStep<Cause, Target> {
	if (!state.controls.includes(control)) return stay(state);
	const next: Live<Target> = { ...state, controls: state.controls.filter((known) => known !== control) };
	return { ...keepFocus<Cause, Target>(next), result: ACCEPTED };
}

function focusLeft<Cause, Target>(state: Live<Target>): BrnPaginationStep<Cause, Target> {
	switch (state.focus.kind) {
		case 'outside': {
			return stay(state);
		}
		case 'inside': {
			return { state: { ...state, focus: { kind: 'outside' } }, commands: [], result: ACCEPTED };
		}
	}
}

function focusBlurred<Cause, Target>(state: Live<Target>, target: Target): BrnPaginationStep<Cause, Target> {
	switch (state.focus.kind) {
		case 'outside': {
			return stay(state);
		}
		case 'inside': {
			return state.focus.target === target ? focusLeft(state) : stay(state);
		}
	}
}

function live<Cause, Target>(
	state: Live<Target>,
	event: BrnPaginationEvent<Cause, Target>,
	context: BrnPaginationContext,
): BrnPaginationStep<Cause, Target> {
	switch (event.type) {
		case 'page-count-changed': {
			return pageCountChanged(state, event.pageCount);
		}
		case 'page-requested': {
			const disabled = brnPaginationControlDisabled(event.ownDisabled, context.disabled, false);
			return requested(state, event.page, event.cause, disabled, context);
		}
		case 'edge-requested': {
			const blocked = brnPaginationEdgeBlocked(event.edge, context.page, state.pageCount);
			const disabled = brnPaginationControlDisabled(event.ownDisabled, context.disabled, blocked);
			const page = brnPaginationEdgeTarget(event.edge, context.page, state.pageCount);
			return requested(state, page, event.cause, disabled, context);
		}
		case 'program-page-requested': {
			return propose<Cause, Target>(state, event.page, null, context);
		}
		case 'page-changed':
		case 'disabled-changed':
		case 'control-disabled-changed': {
			return keepFocus(state);
		}
		case 'control-added': {
			return controlAdded(state, event.control);
		}
		case 'control-removed': {
			return controlRemoved(state, event.control);
		}
		case 'focus-entered': {
			return focusEntered(state, event.target);
		}
		case 'focus-blurred': {
			return focusBlurred(state, event.target);
		}
		case 'focus-left': {
			return focusLeft(state);
		}
		case 'destroyed': {
			return { state: { kind: 'destroyed' }, commands: [], result: ACCEPTED };
		}
	}
}

export function nextBrnPaginationState<Cause, Target>(
	state: BrnPaginationState<Target>,
	event: BrnPaginationEvent<Cause, Target>,
	context: BrnPaginationContext,
): BrnPaginationStep<Cause, Target> {
	switch (state.kind) {
		case 'destroyed': {
			return stay(state);
		}
		case 'live': {
			return live(state, event, context);
		}
	}
}
