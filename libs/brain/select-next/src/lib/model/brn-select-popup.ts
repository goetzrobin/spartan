import { BRN_LIST_NO_HIGHLIGHT, BRN_TYPEAHEAD_IDLE } from '@spartan-ng/brain/core/pure';
import { BRN_SELECT_NOT_ACTIVATING } from './brn-select-activation';
import { brnSelectAlignmentCleared } from './brn-select-alignment-steps';
import { brnSelectAlignmentOfNextOpen, brnSelectOpenHighlight } from './brn-select-derived';
import { brnSelectAnchoredHighlight, brnSelectHighlightCommands } from './brn-select-highlight';
import {
	type BrnSelectBase,
	type BrnSelectCommand,
	type BrnSelectContext,
	type BrnSelectLive,
	type BrnSelectOpen,
	type BrnSelectQueryReset,
	type BrnSelectStep,
	brnSelectIgnored,
	brnSelectStepped,
} from './brn-select-model';
import { BRN_SELECT_GESTURE_AT_OPEN } from './brn-select-press';
import { brnSelectQueryReset } from './brn-select-query';
import { BRN_SELECT_NO_ARROWS } from './brn-select-scroll';
import { brnSelectFirstSelected } from './brn-select-selection';
import { brnSelectTypeaheadWithoutSelection } from './brn-select-typing';

type Live<Key, Value, List, Mark, Part> = BrnSelectLive<Key, Value, List, Mark, Part>;
type Open<Key, Value, List, Mark, Part> = BrnSelectOpen<Key, Value, List, Mark, Part>;
type Commands<Key, Value, List, Mark, Part, Cause> = readonly BrnSelectCommand<Key, Value, List, Mark, Part, Cause>[];
type Closed<Key, Value, List, Mark, Part> = Extract<Live<Key, Value, List, Mark, Part>, { readonly kind: 'closed' }>;

export function brnSelectOpened<Key, Value, List, Mark, Part, Cause>(
	state: Live<Key, Value, List, Mark, Part>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, List, Mark, Part, Cause> {
	switch (state.kind) {
		case 'open': {
			return brnSelectIgnored(state);
		}
		case 'closed':
		case 'closing': {
			const dark: Open<Key, Value, List, Mark, Part> = {
				kind: 'open',
				entries: state.entries,
				list: state.list,
				indicators: state.indicators,
				parts: state.parts,
				value: state.value,
				initial: state.initial,
				typeahead: BRN_TYPEAHEAD_IDLE,
				triggerPress: state.triggerPress,
				opening: brnSelectOpenHighlight(state, context),
				reconcile: state.reconcile,
				query: state.query,
				heldAnchor: brnSelectFirstSelected(state.entries, state.value, context),
				modality: context.openInput === 'keyboard' ? 'keyboard' : 'pointer',
				inputFocused: false,
				anchored: true,
				highlight: BRN_LIST_NO_HIGHLIGHT,
				activation: BRN_SELECT_NOT_ACTIVATING,
				gesture: BRN_SELECT_GESTURE_AT_OPEN,
				alignment: brnSelectAlignmentOfNextOpen(context),
				arrows: BRN_SELECT_NO_ARROWS,
				openedBy: context.openInput,
				autoScroll: null,
				phase: { kind: 'entering', opening: state.openings + 1 },
				openings: state.openings + 1,
			};
			const highlight = brnSelectAnchoredHighlight(dark, dark.highlight, context);
			return brnSelectStepped({ ...dark, highlight }, [
				...brnSelectAlignmentCleared<Key, Value, List, Mark, Part, Cause>(state),
				...unlit<Key, Value, List, Mark, Part, Cause>(state),
				{ type: 'start-timer', timer: 'selection-guard', ms: context.selectionGuardMs },
				{ type: 'settle-opening', opening: state.openings + 1 },
				...brnSelectHighlightCommands<Key, Value, List, Mark, Part, Cause>(dark.highlight, highlight, 'none', context),
			]);
		}
	}
}

export function brnSelectTimersStopped<Key, Value, List, Mark, Part, Cause>(
	state: Live<Key, Value, List, Mark, Part>,
): Commands<Key, Value, List, Mark, Part, Cause> {
	switch (state.kind) {
		case 'closed':
		case 'closing': {
			return [];
		}
		case 'open': {
			const guard: Commands<Key, Value, List, Mark, Part, Cause> = [{ type: 'cancel-timer', timer: 'selection-guard' }];
			return state.autoScroll === null ? guard : [...guard, { type: 'cancel-timer', timer: 'scroll-tick' }];
		}
	}
}

function unlit<Key, Value, List, Mark, Part, Cause>(
	state: Live<Key, Value, List, Mark, Part>,
): Commands<Key, Value, List, Mark, Part, Cause> {
	switch (state.kind) {
		case 'closed': {
			return [];
		}
		case 'closing':
		case 'open': {
			return state.highlight.kind === 'none'
				? []
				: [{ type: 'report-highlight', key: null, index: -1, reason: 'none' }];
		}
	}
}

function baseOf<Key, Value, List, Mark, Part>(
	state: Live<Key, Value, List, Mark, Part>,
): BrnSelectBase<Key, Value, List, Mark, Part> {
	return {
		entries: state.entries,
		list: state.list,
		indicators: state.indicators,
		parts: state.parts,
		value: state.value,
		initial: state.initial,
		typeahead: state.typeahead,
		triggerPress: state.triggerPress,
		opening: 'none',
		reconcile: state.reconcile,
		openings: state.openings,
		query: state.query,
	};
}

function closedOf<Key, Value, List, Mark, Part>(
	state: Live<Key, Value, List, Mark, Part>,
	queryReset: BrnSelectQueryReset,
): Closed<Key, Value, List, Mark, Part> {
	return { ...baseOf(state), kind: 'closed', items: { kind: 'wanted' }, queryReset };
}

function hiddenFrom<Key, Value, List, Mark, Part, Cause>(
	state: Live<Key, Value, List, Mark, Part>,
	context: BrnSelectContext<Value>,
	cleanup: Commands<Key, Value, List, Mark, Part, Cause>,
	typed: boolean,
): BrnSelectStep<Key, Value, List, Mark, Part, Cause> {
	const lit = unlit<Key, Value, List, Mark, Part, Cause>(state);
	const reset = brnSelectQueryReset<Key, Value, List, Mark, Part, Cause>(state, context);
	const waits = lit.length > 0 && reset.length > 0;
	const closed = closedOf(state, waits ? 'after-highlight' : 'none');
	return brnSelectStepped(typed ? brnSelectTypeaheadWithoutSelection(closed, context) : closed, [
		...cleanup,
		...lit,
		...(waits ? [] : reset),
	]);
}

export function brnSelectClosed<Key, Value, List, Mark, Part, Cause>(
	state: Live<Key, Value, List, Mark, Part>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, List, Mark, Part, Cause> {
	switch (state.kind) {
		case 'closed':
		case 'closing': {
			return brnSelectIgnored(state);
		}
		case 'open': {
			const { highlight, arrows, alignment, openedBy } = state;
			const closing: Live<Key, Value, List, Mark, Part> = {
				...baseOf(state),
				kind: 'closing',
				highlight,
				arrows,
				alignment,
				openedBy,
			};
			return brnSelectStepped(
				brnSelectTypeaheadWithoutSelection(closing, context),
				brnSelectTimersStopped<Key, Value, List, Mark, Part, Cause>(state),
			);
		}
	}
}

export function brnSelectHidden<Key, Value, List, Mark, Part, Cause>(
	state: Live<Key, Value, List, Mark, Part>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, List, Mark, Part, Cause> {
	switch (state.kind) {
		case 'closed': {
			return brnSelectIgnored(state);
		}
		case 'closing': {
			return hiddenFrom(state, context, brnSelectAlignmentCleared<Key, Value, List, Mark, Part, Cause>(state), false);
		}
		case 'open': {
			return hiddenFrom(
				state,
				context,
				[
					...brnSelectAlignmentCleared<Key, Value, List, Mark, Part, Cause>(state),
					...brnSelectTimersStopped<Key, Value, List, Mark, Part, Cause>(state),
				],
				true,
			);
		}
	}
}
