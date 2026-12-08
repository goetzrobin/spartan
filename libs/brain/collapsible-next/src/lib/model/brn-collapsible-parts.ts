import type {
	BrnCollapsibleCommand,
	BrnCollapsibleInlineStyle,
	BrnCollapsibleLive,
	BrnCollapsiblePanelEntry,
	BrnCollapsibleStep,
} from './brn-collapsible-model';
import { brnCollapsibleKept } from './brn-collapsible-moves';

type Live<P, R, S> = BrnCollapsibleLive<P, R, S>;
type Step<P, R, S> = BrnCollapsibleStep<P, R, S>;
type Command<P, R, S> = BrnCollapsibleCommand<P, R, S>;

function overridesPresence<P, R, S>(state: Live<P, R, S>, hiddenUntilFound: boolean): boolean {
	return hiddenUntilFound && state.presence.kind === 'attached' && !state.presence.keepMounted;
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

function adopted<P, R, S>(
	state: Live<P, R, S>,
	entry: BrnCollapsiblePanelEntry<P>,
	others: readonly BrnCollapsiblePanelEntry<P>[],
): Step<P, R, S> {
	const suppressed = state.kind === 'open' && state.mountAnimation === 'suppressed';
	const commands: readonly Command<P, R, S>[] = [
		...(overridesPresence(state, entry.hiddenUntilFound) ? [{ type: 'warn-kept-mounted' } as const] : []),
		...(suppressed ? [{ type: 'suppress-animation', panel: entry.panel } as const] : []),
	];
	return { state: { ...withoutHeld(state), panel: { kind: 'attached', ...entry, others } }, commands };
}

export function brnCollapsiblePanelAttached<P, R, S>(
	state: Live<P, R, S>,
	panel: P,
	id: string | null,
	hiddenUntilFound: boolean,
): Step<P, R, S> {
	const entry = { panel, id, hiddenUntilFound };
	if (state.panel.kind !== 'attached') return adopted(state, entry, []);
	if (state.panel.panel === panel) return brnCollapsiblePanelInputChanged(state, panel, id, hiddenUntilFound);
	const others = [...state.panel.others.filter((other) => other.panel !== panel), entry];
	return {
		state: { ...state, panel: { ...state.panel, others } },
		commands: [{ type: 'report-second-panel', attached: state.panel.panel, rejected: panel }],
	};
}

export function brnCollapsiblePanelInputChanged<P, R, S>(
	state: Live<P, R, S>,
	panel: P,
	id: string | null,
	hiddenUntilFound: boolean,
): Step<P, R, S> {
	if (state.panel.kind !== 'attached') return brnCollapsibleKept(state);
	if (state.panel.panel !== panel) {
		const others = state.panel.others.map((other) => (other.panel === panel ? { panel, id, hiddenUntilFound } : other));
		return { state: { ...state, panel: { ...state.panel, others } }, commands: [] };
	}
	const warned = !state.panel.hiddenUntilFound && overridesPresence(state, hiddenUntilFound);
	return {
		state: { ...state, panel: { ...state.panel, id, hiddenUntilFound } },
		commands: warned ? [{ type: 'warn-kept-mounted' }] : [],
	};
}

export function brnCollapsiblePanelDetached<P, R, S>(state: Live<P, R, S>, panel: P): Step<P, R, S> {
	if (state.panel.kind !== 'attached') return brnCollapsibleKept(state);
	if (state.panel.panel !== panel) {
		const others = state.panel.others.filter((other) => other.panel !== panel);
		return { state: { ...state, panel: { ...state.panel, others } }, commands: [] };
	}
	const [next, ...rest] = state.panel.others;
	if (next === undefined) return { state: { ...withoutHeld(state), panel: { kind: 'detached' } }, commands: [] };
	return adopted(state, next, rest);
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

export function brnCollapsiblePresenceAttached<P, R, S>(
	state: Live<P, R, S>,
	presence: R,
	keepMounted: boolean,
): Step<P, R, S> {
	return { state: { ...state, presence: { kind: 'attached', presence, keepMounted, mounted: false } }, commands: [] };
}

export function brnCollapsiblePresenceInputChanged<P, R, S>(
	state: Live<P, R, S>,
	presence: R,
	keepMounted: boolean,
): Step<P, R, S> {
	if (state.presence.kind !== 'attached' || state.presence.presence !== presence) return brnCollapsibleKept(state);
	return { state: { ...state, presence: { ...state.presence, keepMounted } }, commands: [] };
}

export function brnCollapsiblePresenceDetached<P, R, S>(state: Live<P, R, S>, presence: R): Step<P, R, S> {
	if (state.presence.kind !== 'attached' || state.presence.presence !== presence) return brnCollapsibleKept(state);
	return { state: { ...state, presence: { kind: 'none' } }, commands: [] };
}
