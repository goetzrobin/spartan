import { brnCollapsibleMounted } from './brn-collapsible-derived';
import type { BrnCollapsibleInlineStyle, BrnCollapsibleLive, BrnCollapsibleStep } from './brn-collapsible-model';
import { brnCollapsibleKept, brnMountCommands, brnUnmountCommands } from './brn-collapsible-moves';

type Live<P, R, S> = BrnCollapsibleLive<P, R, S>;
type Step<P, R, S> = BrnCollapsibleStep<P, R, S>;

function overridesPresence<P, R, S>(state: Live<P, R, S>, hiddenUntilFound: boolean): boolean {
	return hiddenUntilFound && state.presence.kind === 'attached' && !state.presence.keepMounted;
}

function remounted<P, R, S>(state: Live<P, R, S>): Step<P, R, S> {
	if (state.kind !== 'closed') return { state, commands: brnMountCommands(state) };
	const unmount = brnUnmountCommands(state);
	return { state, commands: unmount.length > 0 ? unmount : brnMountCommands(state) };
}

export function brnCollapsiblePanelAttached<P, R, S>(
	state: Live<P, R, S>,
	panel: P,
	id: string | null,
	hiddenUntilFound: boolean,
): Step<P, R, S> {
	if (state.panel.kind === 'attached' && state.panel.panel !== panel) {
		return { state, commands: [{ type: 'report-second-panel', attached: state.panel.panel, rejected: panel }] };
	}
	const suppressed = state.kind === 'open' && state.mountAnimation === 'suppressed';
	return {
		state: { ...withoutHeld(state), panel: { kind: 'attached', panel, id, hiddenUntilFound } },
		commands: [
			...(overridesPresence(state, hiddenUntilFound) ? [{ type: 'warn-kept-mounted' } as const] : []),
			...(suppressed ? [{ type: 'suppress-animation', panel } as const] : []),
		],
	};
}

function withoutHeld<P, R, S>(state: Live<P, R, S>): Live<P, R, S> {
	switch (state.kind) {
		case 'entering':
		case 'settling':
		case 'open': {
			return { ...state, held: [] };
		}
		case 'closed':
		case 'opening':
		case 'closing':
		case 'leaving':
		case 'ending': {
			return state;
		}
	}
}

export function brnCollapsibleAnimationSuppressed<P, R, S>(
	state: Live<P, R, S>,
	panel: P,
	restore: BrnCollapsibleInlineStyle,
): Step<P, R, S> {
	if (state.kind !== 'open' || state.panel.kind !== 'attached' || state.panel.panel !== panel) {
		return brnCollapsibleKept(state);
	}
	return { state: { ...state, held: [...state.held, restore] }, commands: [] };
}

export function brnCollapsiblePanelInputChanged<P, R, S>(
	state: Live<P, R, S>,
	panel: P,
	id: string | null,
	hiddenUntilFound: boolean,
): Step<P, R, S> {
	if (state.panel.kind !== 'attached' || state.panel.panel !== panel) return brnCollapsibleKept(state);
	const next: Live<P, R, S> = { ...state, panel: { kind: 'attached', panel, id, hiddenUntilFound } };
	const warned = !state.panel.hiddenUntilFound && overridesPresence(state, hiddenUntilFound);
	return {
		state: next,
		commands: [
			...(warned ? [{ type: 'warn-kept-mounted' } as const] : []),
			...(next.kind === 'closed' ? brnUnmountCommands(next) : []),
		],
	};
}

export function brnCollapsiblePanelDetached<P, R, S>(state: Live<P, R, S>, panel: P): Step<P, R, S> {
	if (state.panel.kind !== 'attached' || state.panel.panel !== panel) return brnCollapsibleKept(state);
	return { state: { ...withoutHeld(state), panel: { kind: 'detached' } }, commands: [] };
}

export function brnCollapsiblePresenceAttached<P, R, S>(
	state: Live<P, R, S>,
	presence: R,
	keepMounted: boolean,
): Step<P, R, S> {
	const next: Live<P, R, S> = { ...state, presence: { kind: 'attached', presence, keepMounted } };
	return { state: next, commands: brnCollapsibleMounted(next) || keepMounted ? brnMountCommands(next) : [] };
}

export function brnCollapsiblePresenceInputChanged<P, R, S>(
	state: Live<P, R, S>,
	presence: R,
	keepMounted: boolean,
): Step<P, R, S> {
	if (state.presence.kind !== 'attached' || state.presence.presence !== presence) return brnCollapsibleKept(state);
	return remounted({ ...state, presence: { kind: 'attached', presence, keepMounted } });
}

export function brnCollapsiblePresenceDetached<P, R, S>(state: Live<P, R, S>, presence: R): Step<P, R, S> {
	if (state.presence.kind !== 'attached' || state.presence.presence !== presence) return brnCollapsibleKept(state);
	return { state: { ...state, presence: { kind: 'none' } }, commands: [] };
}
