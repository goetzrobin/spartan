import { BRN_FILTER_NO_HIGHLIGHT } from './brn-filter-highlight';
import type {
	BrnFilterCommand,
	BrnFilterContext,
	BrnFilterEvent,
	BrnFilterLive,
	BrnFilterOpen,
	BrnFilterStep,
	BrnFilterValueChangeReason,
} from './brn-filter-model';
import {
	BRN_FILTER_NO_KEY_RESULT,
	brnFilterHighlightCommands,
	brnFilterSettled,
	brnFilterUnchanged,
} from './brn-filter-settle';

export function brnFilterProposal<Key>(value: string, reason: BrnFilterValueChangeReason): BrnFilterCommand<Key> {
	return { type: 'propose-value', value, reason };
}

export function brnFilterPopupOpened<Key>(
	state: BrnFilterLive<Key>,
	event: Extract<BrnFilterEvent<Key>, { readonly type: 'popup-opened' }>,
	context: BrnFilterContext,
): BrnFilterStep<Key> {
	switch (state.kind) {
		case 'open': {
			return brnFilterUnchanged(state);
		}
		case 'closed':
		case 'closing': {
			const next: BrnFilterOpen<Key> = {
				kind: 'open',
				entries: state.entries,
				groups: state.groups,
				value: state.value,
				result: state.result,
				filteredQuery: state.filteredQuery,
				modality: event.modality,
				inputFocusVisible: event.modality === 'keyboard',
				composing: false,
				anchor: event.anchor,
				highlight: BRN_FILTER_NO_HIGHLIGHT,
			};
			const reset = state.kind === 'closing' && state.value !== '';
			return brnFilterSettled(state, next, context, reset ? [brnFilterProposal('', 'popup-close')] : []);
		}
	}
}

export function brnFilterPopupClosed<Key>(state: BrnFilterLive<Key>, context: BrnFilterContext): BrnFilterStep<Key> {
	switch (state.kind) {
		case 'closed': {
			return brnFilterUnchanged(state);
		}
		case 'open': {
			const list = {
				entries: state.entries,
				groups: state.groups,
				value: state.value,
				result: state.result,
				filteredQuery: state.filteredQuery,
			};
			if (state.value !== '') {
				return brnFilterSettled(
					state,
					{ kind: 'closing', ...list, held: state.value, highlight: state.highlight },
					context,
					[],
				);
			}
			return {
				state: { kind: 'closed', ...list },
				commands: brnFilterHighlightCommands(state.highlight, BRN_FILTER_NO_HIGHLIGHT, 'none'),
				result: BRN_FILTER_NO_KEY_RESULT,
			};
		}
		case 'closing': {
			return brnFilterUnchanged(state);
		}
	}
}

export function brnFilterPopupHidden<Key>(state: BrnFilterLive<Key>, context: BrnFilterContext): BrnFilterStep<Key> {
	switch (state.kind) {
		case 'closed':
		case 'open': {
			return brnFilterUnchanged(state);
		}
		case 'closing': {
			const next: BrnFilterLive<Key> = {
				kind: 'closed',
				entries: state.entries,
				groups: state.groups,
				value: state.value,
				result: state.result,
				filteredQuery: state.filteredQuery,
			};
			return brnFilterSettled(state, next, context, state.value === '' ? [] : [brnFilterProposal('', 'popup-close')]);
		}
	}
}

export function brnFilterDestroyed<Key>(state: BrnFilterLive<Key>): BrnFilterStep<Key> {
	const pending = state.kind === 'closing' && state.value !== '';
	return {
		state: { kind: 'destroyed' },
		commands: pending ? [brnFilterProposal('', 'popup-close')] : [],
		result: BRN_FILTER_NO_KEY_RESULT,
	};
}
