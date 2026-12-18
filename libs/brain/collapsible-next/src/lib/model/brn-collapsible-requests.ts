import {
	brnCollapsibleExpanded,
	brnCollapsiblePersistsStartingStyle,
	brnCollapsibleShared,
} from './brn-collapsible-derived';
import type {
	BrnCollapsibleChangeReason,
	BrnCollapsibleCommand,
	BrnCollapsibleContext,
	BrnCollapsibleLive,
	BrnCollapsibleProposalOrigin,
	BrnCollapsibleStartingStyle,
	BrnCollapsibleStep,
} from './brn-collapsible-model';
import { brnCollapsibleClosed, brnCollapsibleKept, brnCollapsibleOpened } from './brn-collapsible-moves';

type Live<P, R, S> = BrnCollapsibleLive<P, R, S>;
type Command<P, R, S> = BrnCollapsibleCommand<P, R, S>;
type Step<P, R, S> = BrnCollapsibleStep<P, R, S>;

export function brnCollapsibleSkipsMotion<P, R, S>(state: Live<P, R, S>): boolean {
	return state.kind === 'closed' && state.reveal.kind === 'deciding' && state.reveal.skipsMotion;
}

export function brnCollapsibleMoved<P, R, S>(state: Live<P, R, S>, expanded: boolean): Step<P, R, S> {
	if (brnCollapsibleExpanded(state) === expanded) return brnCollapsibleKept(state);
	return expanded ? brnCollapsibleOpened(state, brnCollapsibleSkipsMotion(state)) : brnCollapsibleClosed(state);
}

export function brnCollapsibleInitialized<P, R, S>(state: Live<P, R, S>, expanded: boolean): Step<P, R, S> {
	if (state.kind !== 'closed' || !expanded) return brnCollapsibleKept(state);
	return {
		state: { ...brnCollapsibleShared(state), kind: 'open', mountAnimation: 'suppressed', held: [] },
		commands: state.panel.kind === 'attached' ? [{ type: 'suppress-animation', panel: state.panel.panel }] : [],
	};
}

function proposed<P, R, S>(
	state: Live<P, R, S>,
	expanded: boolean,
	reason: BrnCollapsibleChangeReason,
	origin: BrnCollapsibleProposalOrigin,
	source: S,
): Step<P, R, S> {
	const id = state.announced;
	return {
		state: {
			...state,
			announced: id + 1,
			proposal: { kind: 'pending', id, expanded, reason, origin, source },
		},
		commands: [{ type: 'announce-change', proposal: id, expanded, reason, source }],
	};
}

export function brnCollapsibleToggled<P, R, S>(
	state: Live<P, R, S>,
	reason: BrnCollapsibleChangeReason,
	source: S,
	triggerDisabled: boolean,
	context: BrnCollapsibleContext,
): Step<P, R, S> {
	if (context.disabled || triggerDisabled || state.proposal.kind === 'pending') return brnCollapsibleKept(state);
	return proposed(state, !brnCollapsibleExpanded(state), reason, 'press', source);
}

function decidingReveal<P, R, S>(
	state: Live<P, R, S>,
	skipsMotion: boolean,
	startingStyle: BrnCollapsibleStartingStyle,
	commands: readonly Command<P, R, S>[],
	context: BrnCollapsibleContext,
): Step<P, R, S> {
	if (state.kind !== 'closed') return brnCollapsibleKept(state);
	const change = state.change + 1;
	return {
		state: { ...state, change, proposal: { kind: 'none' }, reveal: { kind: 'deciding', skipsMotion, startingStyle } },
		commands: [
			...commands,
			{ type: 'await-delay', wait: { kind: 'reveal-decision', change }, delay: context.revealDecisionDelay },
		],
	};
}

export function brnCollapsibleMatchFound<P, R, S>(
	state: Live<P, R, S>,
	panel: P,
	source: S,
	context: BrnCollapsibleContext,
): Step<P, R, S> {
	if (state.kind !== 'closed' || state.proposal.kind === 'pending' || state.reveal.kind !== 'none') {
		return brnCollapsibleKept(state);
	}
	if (state.panel.kind !== 'attached' || state.panel.panel !== panel) return brnCollapsibleKept(state);
	if (context.disabled) return decidingReveal(state, false, 'kept', [], context);
	return proposed(state, true, 'none', 'match', source);
}

export function brnCollapsibleChangeCancelled<P, R, S>(
	state: Live<P, R, S>,
	proposal: number,
	context: BrnCollapsibleContext,
): Step<P, R, S> {
	if (state.proposal.kind !== 'pending' || state.proposal.id !== proposal) return brnCollapsibleKept(state);
	switch (state.proposal.origin) {
		case 'press': {
			return { state: { ...state, proposal: { kind: 'none' } }, commands: [] };
		}
		case 'match': {
			return decidingReveal(state, false, 'kept', [], context);
		}
	}
}

function revealCommands<P, R, S>(state: Live<P, R, S>): readonly Command<P, R, S>[] {
	return state.panel.kind === 'attached' && brnCollapsiblePersistsStartingStyle(state)
		? [{ type: 'reveal-panel', panel: state.panel.panel }]
		: [];
}

export function brnCollapsibleChangeAnnounced<P, R, S>(
	state: Live<P, R, S>,
	proposal: number,
	context: BrnCollapsibleContext,
): Step<P, R, S> {
	const pending = state.proposal;
	if (pending.kind !== 'pending' || pending.id !== proposal) return brnCollapsibleKept(state);
	const { expanded, reason, source } = pending;
	const emitted: Command<P, R, S> = { type: 'emit-change', expanded, reason, source };
	const settled: Live<P, R, S> = { ...state, proposal: { kind: 'none' } };
	switch (pending.origin) {
		case 'press': {
			if (context.controlled) return { state: settled, commands: [emitted] };
			const moved = brnCollapsibleMoved(settled, pending.expanded);
			return { state: moved.state, commands: [emitted, ...moved.commands] };
		}
		case 'match': {
			const revealed = revealCommands(settled);
			if (context.controlled) {
				const startingStyle = revealed.length > 0 ? 'dropped' : 'kept';
				return decidingReveal(settled, true, startingStyle, [emitted, ...revealed], context);
			}
			const opened = brnCollapsibleOpened(settled, true);
			return { state: opened.state, commands: [emitted, ...revealed, ...opened.commands] };
		}
	}
}
