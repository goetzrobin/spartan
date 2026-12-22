import type {
	BrnFilterCommand,
	BrnFilterContext,
	BrnFilterEvent,
	BrnFilterLive,
	BrnFilterOpen,
	BrnFilterStep,
	BrnFilterValueChangeReason,
} from './filter-model';
import {
	BRN_FILTER_NO_KEY_RESULT,
	brnFilterHighlightCommands,
	brnFilterSettled,
	brnFilterUnchanged,
} from './filter-settle';
import { BRN_LIST_NO_HIGHLIGHT as BRN_FILTER_NO_HIGHLIGHT } from './list-highlight';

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
				matching: state.matching,
				modality: event.modality,
				inputFocusVisible: event.modality === 'keyboard',
				anchor: event.anchor,
				highlight: BRN_FILTER_NO_HIGHLIGHT,
			};
			const reset = state.kind === 'closing' && state.value !== '';
			return brnFilterSettled(state, next, context, 'opened', reset ? [brnFilterProposal('', 'popup-close')] : []);
		}
	}
}

export function brnFilterPopupClosed<Key>(state: BrnFilterLive<Key>): BrnFilterStep<Key> {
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
				matching: state.matching,
			};
			if (state.value !== '') {
				return brnFilterUnchanged({ kind: 'closing', ...list, held: state.value, highlight: state.highlight });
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
				matching: state.matching,
			};
			const reset = state.value === '' ? [] : [brnFilterProposal<Key>('', 'popup-close')];
			return brnFilterSettled(state, next, context, 'list', reset);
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
