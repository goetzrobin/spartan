import type { BrnPx } from '@spartan-ng/brain/core';
import type {
	BrnCollapsibleExtent,
	BrnCollapsibleInlineStyle,
	BrnCollapsibleLive,
	BrnCollapsibleShared,
	BrnCollapsibleSize,
	BrnCollapsibleState,
	BrnCollapsibleStatus,
} from './brn-collapsible-model';
import { BRN_COLLAPSIBLE_AUTO } from './brn-collapsible-model';

type State<P, R, S> = BrnCollapsibleState<P, R, S>;
type Live<P, R, S> = BrnCollapsibleLive<P, R, S>;

export function brnCollapsibleShared<P, R, S>(state: Live<P, R, S>): BrnCollapsibleShared<P, R, S> {
	return {
		change: state.change,
		announced: state.announced,
		proposal: state.proposal,
		panel: state.panel,
		presence: state.presence,
		natural: state.natural,
	};
}

export function brnCollapsibleExpanded<P, R, S>(state: State<P, R, S>): boolean {
	switch (state.kind) {
		case 'opening':
		case 'entering':
		case 'settling':
		case 'open': {
			return true;
		}
		case 'closed':
		case 'closing':
		case 'leaving':
		case 'ending':
		case 'destroyed': {
			return false;
		}
	}
}

export function brnCollapsibleMounted<P, R, S>(state: State<P, R, S>): boolean {
	switch (state.kind) {
		case 'closed':
		case 'destroyed': {
			return false;
		}
		case 'opening':
		case 'entering':
		case 'settling':
		case 'open':
		case 'closing':
		case 'leaving':
		case 'ending': {
			return true;
		}
	}
}

export function brnCollapsibleStatus<P, R, S>(state: State<P, R, S>): BrnCollapsibleStatus {
	switch (state.kind) {
		case 'closed':
		case 'destroyed': {
			return 'unmounted';
		}
		case 'opening': {
			return state.instant ? 'idle' : 'starting';
		}
		case 'entering': {
			return 'starting';
		}
		case 'settling':
		case 'open': {
			return 'idle';
		}
		case 'closing':
		case 'leaving': {
			return state.starting ? 'starting' : 'idle';
		}
		case 'ending': {
			return 'ending';
		}
	}
}

export function brnCollapsibleHiddenUntilFound<P, R, S>(state: State<P, R, S>): boolean {
	return state.kind !== 'destroyed' && state.panel.kind === 'attached' && state.panel.hiddenUntilFound;
}

export function brnCollapsibleKeepsMounted<P, R, S>(state: Live<P, R, S>): boolean {
	return (state.presence.kind === 'attached' && state.presence.keepMounted) || brnCollapsibleHiddenUntilFound(state);
}

export function brnCollapsiblePersistsStartingStyle<P, R, S>(state: State<P, R, S>): boolean {
	if (state.kind !== 'closed' || !brnCollapsibleHiddenUntilFound(state) || state.motion === 'animation') return false;
	return state.reveal.kind === 'none' || state.reveal.startingStyle === 'kept';
}

export function brnCollapsibleStartingStyle<P, R, S>(state: State<P, R, S>): boolean {
	return brnCollapsibleStatus(state) === 'starting' || brnCollapsiblePersistsStartingStyle(state);
}

export function brnCollapsibleEndingStyle<P, R, S>(state: State<P, R, S>): boolean {
	return state.kind === 'ending';
}

export function brnCollapsibleHidden<P, R, S>(state: State<P, R, S>): 'until-found' | '' | null {
	if (state.kind !== 'closed' || state.reveal.kind !== 'none') return null;
	return brnCollapsibleHiddenUntilFound(state) ? 'until-found' : '';
}

export function brnCollapsibleExtentOf<P, R, S>(state: State<P, R, S>): BrnCollapsibleExtent {
	switch (state.kind) {
		case 'entering':
		case 'settling':
		case 'closing':
		case 'leaving':
		case 'ending': {
			return state.extent;
		}
		case 'closed':
		case 'opening':
		case 'open':
		case 'destroyed': {
			return BRN_COLLAPSIBLE_AUTO;
		}
	}
}

function length(extent: BrnCollapsibleExtent, pick: (size: BrnCollapsibleSize) => BrnPx): string {
	switch (extent.kind) {
		case 'auto': {
			return 'auto';
		}
		case 'measured': {
			return `${pick(extent.size)}px`;
		}
	}
}

export function brnCollapsiblePanelHeight<P, R, S>(state: State<P, R, S>): string {
	return length(brnCollapsibleExtentOf(state), (size) => size.height);
}

export function brnCollapsiblePanelWidth<P, R, S>(state: State<P, R, S>): string {
	return length(brnCollapsibleExtentOf(state), (size) => size.width);
}

export function brnCollapsibleNaturalHeight<P, R, S>(state: State<P, R, S>): BrnPx | null {
	return state.kind !== 'destroyed' && state.natural.kind === 'measured' ? state.natural.size.height : null;
}

export function brnCollapsibleNaturalWidth<P, R, S>(state: State<P, R, S>): BrnPx | null {
	return state.kind !== 'destroyed' && state.natural.kind === 'measured' ? state.natural.size.width : null;
}

export function brnCollapsibleEntering<P, R, S>(state: State<P, R, S>): boolean {
	switch (state.kind) {
		case 'opening': {
			return !state.instant;
		}
		case 'entering':
		case 'settling': {
			return true;
		}
		case 'closed':
		case 'open':
		case 'closing':
		case 'leaving':
		case 'ending':
		case 'destroyed': {
			return false;
		}
	}
}

export function brnCollapsibleExiting<P, R, S>(state: State<P, R, S>): boolean {
	switch (state.kind) {
		case 'closing':
		case 'leaving':
		case 'ending': {
			return true;
		}
		case 'closed':
		case 'opening':
		case 'entering':
		case 'settling':
		case 'open':
		case 'destroyed': {
			return false;
		}
	}
}

export function brnCollapsibleControls<P, R, S>(state: State<P, R, S>, defaultId: string): string | null {
	if (state.kind === 'destroyed' || !brnCollapsibleExpanded(state)) return null;
	switch (state.panel.kind) {
		case 'unregistered': {
			return defaultId;
		}
		case 'attached': {
			return state.panel.id ?? defaultId;
		}
		case 'detached': {
			return null;
		}
	}
}

export function brnCollapsibleHeldStyles<P, R, S>(state: Live<P, R, S>): readonly BrnCollapsibleInlineStyle[] {
	switch (state.kind) {
		case 'entering':
		case 'settling':
		case 'open': {
			return state.held;
		}
		case 'closed':
		case 'opening':
		case 'closing':
		case 'leaving':
		case 'ending': {
			return [];
		}
	}
}

export function brnCollapsiblePanels<P, R, S>(state: State<P, R, S>): readonly P[] {
	if (state.kind === 'destroyed' || state.panel.kind !== 'attached') return [];
	return [state.panel.panel, ...state.panel.others.map((other) => other.panel)];
}
