import { BRN_LIST_NO_HIGHLIGHT, BRN_TYPEAHEAD_IDLE } from '@spartan-ng/brain/core/pure';
import { BRN_SELECT_NOT_ACTIVATING } from './brn-select-activation';
import { brnSelectAnchoredHighlight, brnSelectHighlightCommands } from './brn-select-highlight';
import {
	type BrnSelectBase,
	type BrnSelectCommand,
	type BrnSelectContext,
	type BrnSelectLive,
	type BrnSelectOpen,
	type BrnSelectStep,
	brnSelectIgnored,
	brnSelectStepped,
} from './brn-select-model';
import { BRN_SELECT_GUARDED } from './brn-select-press';
import { BRN_SELECT_NO_ARROWS, BRN_SELECT_NO_PX } from './brn-select-scroll';
import { brnSelectFirstSelected } from './brn-select-selection';
import { brnSelectTypeaheadWithoutSelection } from './brn-select-typing';

type Live<Key, Value> = BrnSelectLive<Key, Value>;
type Open<Key, Value> = BrnSelectOpen<Key, Value>;
type Commands<Key, Value, Cause> = readonly BrnSelectCommand<Key, Value, Cause>[];
type Closed<Key, Value> = Extract<Live<Key, Value>, { readonly kind: 'closed' }>;

export function brnSelectOpened<Key, Value, Cause>(
	state: Live<Key, Value>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, Cause> {
	switch (state.kind) {
		case 'open': {
			return brnSelectIgnored(state);
		}
		case 'closed':
		case 'closing': {
			const dark: Open<Key, Value> = {
				kind: 'open',
				entries: state.entries,
				list: state.list,
				indicators: state.indicators,
				value: state.value,
				initial: state.initial,
				typeahead: BRN_TYPEAHEAD_IDLE,
				opening: state.opening,
				heldAnchor: brnSelectFirstSelected(state.entries, state.value, context),
				modality: context.openInput === 'keyboard' ? 'keyboard' : 'pointer',
				anchored: true,
				highlight: BRN_LIST_NO_HIGHLIGHT,
				activation: BRN_SELECT_NOT_ACTIVATING,
				guard: BRN_SELECT_GUARDED,
				dragPx: BRN_SELECT_NO_PX,
				pressed: null,
				itemPointer: 'mouse',
				alignmentRefused: false,
				arrows: BRN_SELECT_NO_ARROWS,
				autoScroll: null,
			};
			const highlight = brnSelectAnchoredHighlight(dark, dark.highlight, context);
			return brnSelectStepped({ ...dark, highlight }, [
				{ type: 'start-timer', timer: 'selection-guard', ms: context.selectionGuardMs },
				...brnSelectHighlightCommands<Key, Value, Cause>(dark.highlight, highlight, 'none', context),
			]);
		}
	}
}

export function brnSelectTimersStopped<Key, Value, Cause>(state: Live<Key, Value>): Commands<Key, Value, Cause> {
	switch (state.kind) {
		case 'closed':
		case 'closing': {
			return [];
		}
		case 'open': {
			const guard: Commands<Key, Value, Cause> = [{ type: 'cancel-timer', timer: 'selection-guard' }];
			return state.autoScroll === null ? guard : [...guard, { type: 'cancel-timer', timer: 'scroll-tick' }];
		}
	}
}

function unlit<Key, Value, Cause>(state: Open<Key, Value>): Commands<Key, Value, Cause> {
	switch (state.highlight.kind) {
		case 'none': {
			return [];
		}
		case 'item': {
			return [{ type: 'report-highlight', key: null, index: -1, reason: 'none' }];
		}
	}
}

function baseOf<Key, Value>(state: Live<Key, Value>): BrnSelectBase<Key, Value> {
	return {
		entries: state.entries,
		list: state.list,
		indicators: state.indicators,
		value: state.value,
		initial: state.initial,
		typeahead: state.typeahead,
		opening: 'none',
	};
}

function closedOf<Key, Value>(state: Live<Key, Value>): Closed<Key, Value> {
	return { ...baseOf(state), kind: 'closed', items: { kind: 'wanted' } };
}

export function brnSelectClosed<Key, Value, Cause>(
	state: Live<Key, Value>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, Cause> {
	switch (state.kind) {
		case 'closed':
		case 'closing': {
			return brnSelectIgnored(state);
		}
		case 'open': {
			const closing: Live<Key, Value> = { ...baseOf(state), kind: 'closing', arrows: state.arrows };
			return brnSelectStepped(brnSelectTypeaheadWithoutSelection(closing, context), [
				...brnSelectTimersStopped<Key, Value, Cause>(state),
				...unlit<Key, Value, Cause>(state),
			]);
		}
	}
}

export function brnSelectHidden<Key, Value, Cause>(
	state: Live<Key, Value>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, Cause> {
	switch (state.kind) {
		case 'closed': {
			return brnSelectIgnored(state);
		}
		case 'closing': {
			return brnSelectStepped(closedOf(state));
		}
		case 'open': {
			return brnSelectStepped(brnSelectTypeaheadWithoutSelection(closedOf(state), context), [
				...brnSelectTimersStopped<Key, Value, Cause>(state),
				...unlit<Key, Value, Cause>(state),
			]);
		}
	}
}
