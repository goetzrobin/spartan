import type { BrnOpenHighlight } from '@spartan-ng/brain/core';
import { BRN_LIST_NO_HIGHLIGHT, BRN_TYPEAHEAD_IDLE } from '@spartan-ng/brain/core/pure';
import { BRN_SELECT_NOT_ACTIVATING } from './brn-select-activation';
import { brnSelectAlignmentOwnsPlacement } from './brn-select-alignment';
import { brnSelectAlignmentCleared } from './brn-select-alignment-steps';
import { brnSelectAlignmentOfNextOpen, brnSelectAsksForPlacement } from './brn-select-derived';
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

export type BrnSelectOpening =
	{ readonly kind: 'announced'; readonly highlight: BrnOpenHighlight } | { readonly kind: 'set-by-key' };

type Live<Key, Value, List> = BrnSelectLive<Key, Value, List>;
type Open<Key, Value, List> = BrnSelectOpen<Key, Value, List>;
type Commands<Key, Value, List, Cause> = readonly BrnSelectCommand<Key, Value, List, Cause>[];
type Closed<Key, Value, List> = Extract<Live<Key, Value, List>, { readonly kind: 'closed' }>;

export function brnSelectOpened<Key, Value, List, Cause>(
	state: Live<Key, Value, List>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, List, Cause> {
	switch (state.kind) {
		case 'open': {
			return brnSelectIgnored(state);
		}
		case 'closed':
		case 'closing': {
			const dark: Open<Key, Value, List> = {
				kind: 'open',
				entries: state.entries,
				list: state.list,
				indicators: state.indicators,
				parts: state.parts,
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
				alignment: brnSelectAlignmentOfNextOpen(context),
				arrows: BRN_SELECT_NO_ARROWS,
				openedBy: context.openInput,
				autoScroll: null,
			};
			const highlight = brnSelectAnchoredHighlight(dark, dark.highlight, context);
			const declines = brnSelectAsksForPlacement(context) && !brnSelectAlignmentOwnsPlacement(dark.alignment);
			return brnSelectStepped({ ...dark, highlight }, [
				...brnSelectAlignmentCleared<Key, Value, List, Cause>(state),
				...(declines ? [{ type: 'release-placement' } as const] : []),
				{ type: 'start-timer', timer: 'selection-guard', ms: context.selectionGuardMs },
				...brnSelectHighlightCommands<Key, Value, List, Cause>(dark.highlight, highlight, 'none', context),
			]);
		}
	}
}

export function brnSelectTimersStopped<Key, Value, List, Cause>(
	state: Live<Key, Value, List>,
): Commands<Key, Value, List, Cause> {
	switch (state.kind) {
		case 'closed':
		case 'closing': {
			return [];
		}
		case 'open': {
			const guard: Commands<Key, Value, List, Cause> = [{ type: 'cancel-timer', timer: 'selection-guard' }];
			return state.autoScroll === null ? guard : [...guard, { type: 'cancel-timer', timer: 'scroll-tick' }];
		}
	}
}

function unlit<Key, Value, List, Cause>(state: Open<Key, Value, List>): Commands<Key, Value, List, Cause> {
	switch (state.highlight.kind) {
		case 'none': {
			return [];
		}
		case 'item': {
			return [{ type: 'report-highlight', key: null, index: -1, reason: 'none' }];
		}
	}
}

function baseOf<Key, Value, List>(state: Live<Key, Value, List>): BrnSelectBase<Key, Value, List> {
	return {
		entries: state.entries,
		list: state.list,
		indicators: state.indicators,
		parts: state.parts,
		value: state.value,
		initial: state.initial,
		typeahead: state.typeahead,
		opening: 'none',
	};
}

function closedOf<Key, Value, List>(state: Live<Key, Value, List>): Closed<Key, Value, List> {
	return { ...baseOf(state), kind: 'closed', items: { kind: 'wanted' } };
}

export function brnSelectClosed<Key, Value, List, Cause>(
	state: Live<Key, Value, List>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, List, Cause> {
	switch (state.kind) {
		case 'closed':
		case 'closing': {
			return brnSelectIgnored(state);
		}
		case 'open': {
			const { arrows, alignment, openedBy } = state;
			const closing: Live<Key, Value, List> = { ...baseOf(state), kind: 'closing', arrows, alignment, openedBy };
			return brnSelectStepped(brnSelectTypeaheadWithoutSelection(closing, context), [
				...brnSelectTimersStopped<Key, Value, List, Cause>(state),
				...unlit<Key, Value, List, Cause>(state),
			]);
		}
	}
}

export function brnSelectHidden<Key, Value, List, Cause>(
	state: Live<Key, Value, List>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, List, Cause> {
	switch (state.kind) {
		case 'closed': {
			return brnSelectIgnored(state);
		}
		case 'closing': {
			return brnSelectStepped(closedOf(state), brnSelectAlignmentCleared<Key, Value, List, Cause>(state));
		}
		case 'open': {
			return brnSelectStepped(brnSelectTypeaheadWithoutSelection(closedOf(state), context), [
				...brnSelectAlignmentCleared<Key, Value, List, Cause>(state),
				...brnSelectTimersStopped<Key, Value, List, Cause>(state),
				...unlit<Key, Value, List, Cause>(state),
			]);
		}
	}
}
