import { BRN_TYPEAHEAD_IDLE } from '@spartan-ng/brain/core/pure';
import {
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
			const open: Open<Key, Value> = {
				kind: 'open',
				entries: state.entries,
				value: state.value,
				initial: state.initial,
				typeahead: BRN_TYPEAHEAD_IDLE,
				itemsWanted: true,
				opening: state.opening,
				heldAnchor: brnSelectFirstSelected(state.entries, state.value, context),
				guard: BRN_SELECT_GUARDED,
				dragPx: BRN_SELECT_NO_PX,
				pressed: null,
				alignmentRefused: false,
				arrows: BRN_SELECT_NO_ARROWS,
				autoScroll: null,
			};
			return brnSelectStepped(open, [{ type: 'start-timer', timer: 'selection-guard', ms: context.selectionGuardMs }]);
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

function closedOf<Key, Value>(state: Live<Key, Value>): Closed<Key, Value> {
	return {
		kind: 'closed',
		entries: state.entries,
		value: state.value,
		initial: state.initial,
		typeahead: state.typeahead,
		itemsWanted: state.itemsWanted,
		opening: 'none',
	};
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
			const closing: Live<Key, Value> = { ...closedOf(state), kind: 'closing', arrows: state.arrows };
			return brnSelectStepped(brnSelectTypeaheadWithoutSelection(closing, context), brnSelectTimersStopped(state));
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
			return brnSelectStepped(
				brnSelectTypeaheadWithoutSelection(closedOf(state), context),
				brnSelectTimersStopped(state),
			);
		}
	}
}
