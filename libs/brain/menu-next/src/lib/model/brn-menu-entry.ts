import type { BrnMenuOpenHighlight } from './brn-menu-navigation';

export type BrnMenuEntryState =
	| { readonly kind: 'idle' }
	| { readonly kind: 'opening'; readonly highlight: BrnMenuOpenHighlight }
	| { readonly kind: 'open'; readonly highlight: BrnMenuOpenHighlight };

export type BrnMenuEntryEvent =
	| { readonly type: 'open-requested'; readonly highlight: BrnMenuOpenHighlight }
	| { readonly type: 'popover-opened' }
	| { readonly type: 'popover-closed' };

export const BRN_MENU_ENTRY_IDLE: BrnMenuEntryState = { kind: 'idle' };

function opened(state: BrnMenuEntryState): BrnMenuEntryState {
	switch (state.kind) {
		case 'idle': {
			return { kind: 'open', highlight: 'none' };
		}
		case 'opening': {
			return { kind: 'open', highlight: state.highlight };
		}
		case 'open': {
			return state;
		}
	}
}

export function brnMenuEntryTransition(state: BrnMenuEntryState, event: BrnMenuEntryEvent): BrnMenuEntryState {
	switch (event.type) {
		case 'open-requested': {
			return state.kind === 'open' ? state : { kind: 'opening', highlight: event.highlight };
		}
		case 'popover-opened': {
			return opened(state);
		}
		case 'popover-closed': {
			return state.kind === 'open' ? BRN_MENU_ENTRY_IDLE : state;
		}
	}
}

export function brnMenuEntryHighlight(state: BrnMenuEntryState): BrnMenuOpenHighlight {
	return state.kind === 'idle' ? 'none' : state.highlight;
}
