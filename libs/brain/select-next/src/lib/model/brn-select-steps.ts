import type { BrnOpenHighlight } from '@spartan-ng/brain/core';
import { BRN_TYPEAHEAD_IDLE } from '@spartan-ng/brain/core/pure';
import { brnSelectAlignsItemWithTrigger } from './brn-select-derived';
import {
	brnSelectHighlightCommands,
	brnSelectItemHovered,
	brnSelectItemsLeft,
	brnSelectRelistedHighlight,
} from './brn-select-highlight';
import { brnSelectKeyPressed } from './brn-select-keys';
import {
	type BrnSelectContext,
	type BrnSelectEvent,
	type BrnSelectLive,
	type BrnSelectOpen,
	type BrnSelectState,
	type BrnSelectStep,
	brnSelectIgnored,
	brnSelectStepped,
} from './brn-select-model';
import { brnSelectClosed, brnSelectHidden, brnSelectOpened, brnSelectTimersStopped } from './brn-select-popup';
import {
	BRN_SELECT_UNGUARDED,
	brnSelectItemClicked,
	brnSelectItemDragged,
	brnSelectItemPointerDown,
	brnSelectItemReleased,
} from './brn-select-press';
import { BRN_SELECT_NO_ARROWS } from './brn-select-scroll';
import { brnSelectPointed, brnSelectScrollTicked } from './brn-select-scroll-steps';
import { brnSelectAutofillMatch, brnSelectOrphanRepair } from './brn-select-selection';
import { brnSelectTypeaheadWithoutSelection } from './brn-select-typing';

type Live<Key, Value> = BrnSelectLive<Key, Value>;
type Open<Key, Value> = BrnSelectOpen<Key, Value>;

function whenOpen<Key, Value, Cause>(
	state: Live<Key, Value>,
	step: (open: Open<Key, Value>) => BrnSelectStep<Key, Value, Cause>,
): BrnSelectStep<Key, Value, Cause> {
	switch (state.kind) {
		case 'open': {
			return step(state);
		}
		case 'closed':
		case 'closing': {
			return brnSelectIgnored(state);
		}
	}
}

function itemsChanged<Key, Value, Cause>(
	state: Live<Key, Value>,
	event: Extract<BrnSelectEvent<Key, Value, Cause>, { readonly type: 'items-changed' }>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, Cause> {
	const repair = brnSelectOrphanRepair<Key, Value, Cause>(state, event.entries, context);
	switch (state.kind) {
		case 'closed':
		case 'closing': {
			return brnSelectStepped({ ...state, entries: event.entries }, repair);
		}
		case 'open': {
			const highlight = brnSelectRelistedHighlight(state, event.entries, context);
			const arrows = brnSelectAlignsItemWithTrigger(state, context) ? BRN_SELECT_NO_ARROWS : state.arrows;
			return brnSelectStepped({ ...state, entries: event.entries, highlight, arrows }, [
				...repair,
				...brnSelectHighlightCommands<Key, Value, Cause>(state.highlight, highlight, 'none', context),
			]);
		}
	}
}

function valueChanged<Key, Value, Cause>(
	state: Live<Key, Value>,
	event: Extract<BrnSelectEvent<Key, Value, Cause>, { readonly type: 'value-changed' }>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, Cause> {
	if (event.value.kind !== state.value.kind) return brnSelectIgnored(state);
	switch (state.kind) {
		case 'open': {
			return brnSelectStepped({ ...state, value: event.value });
		}
		case 'closed':
		case 'closing': {
			return brnSelectStepped(brnSelectTypeaheadWithoutSelection({ ...state, value: event.value }, context));
		}
	}
}

function autofilled<Key, Value, Cause>(
	state: Live<Key, Value>,
	event: Extract<BrnSelectEvent<Key, Value, Cause>, { readonly type: 'autofilled' }>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, Cause> {
	if (context.disabled || context.readOnly) return brnSelectIgnored(state);
	const wanted: Live<Key, Value> = { ...state, itemsWanted: true };
	const match = state.value.kind === 'multiple' ? null : brnSelectAutofillMatch(state.entries, event.text, context);
	if (match === null) return brnSelectStepped(wanted);
	const value = { kind: 'single', value: match.value } as const;
	return brnSelectStepped(wanted, [
		{ type: 'propose-change', value, reason: 'none', cause: event.cause, toggled: null },
	]);
}

function focusLeft<Key, Value, Cause>(state: Live<Key, Value>): BrnSelectStep<Key, Value, Cause> {
	switch (state.kind) {
		case 'open': {
			return brnSelectStepped({ ...state, typeahead: BRN_TYPEAHEAD_IDLE, activating: null });
		}
		case 'closed':
		case 'closing': {
			return brnSelectStepped({ ...state, typeahead: BRN_TYPEAHEAD_IDLE });
		}
	}
}

function keyReleased<Key, Value, Cause>(state: Open<Key, Value>, key: string): BrnSelectStep<Key, Value, Cause> {
	if (state.activating === null || (key !== 'Enter' && key !== ' ')) return brnSelectIgnored(state);
	return brnSelectStepped({ ...state, activating: null });
}

function opening<Key, Value, Cause>(
	state: Live<Key, Value>,
	highlight: BrnOpenHighlight,
): BrnSelectStep<Key, Value, Cause> {
	switch (state.kind) {
		case 'open': {
			return brnSelectIgnored(state);
		}
		case 'closed':
		case 'closing': {
			return brnSelectStepped({ ...state, opening: highlight });
		}
	}
}

function live<Key, Value, Cause>(
	state: Live<Key, Value>,
	event: BrnSelectEvent<Key, Value, Cause>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, Cause> {
	switch (event.type) {
		case 'items-changed': {
			return itemsChanged(state, event, context);
		}
		case 'value-changed': {
			return valueChanged(state, event, context);
		}
		case 'mode-changed': {
			if (event.value.kind === state.value.kind)
				return valueChanged(state, { ...event, type: 'value-changed' }, context);
			return brnSelectStepped(brnSelectTypeaheadWithoutSelection({ ...state, value: event.value }, context));
		}
		case 'opening': {
			return opening(state, event.highlight);
		}
		case 'popup-opened': {
			return brnSelectOpened(state, context);
		}
		case 'popup-closed': {
			return brnSelectClosed(state, context);
		}
		case 'popup-hidden': {
			return brnSelectHidden(state, context);
		}
		case 'selection-guard-elapsed': {
			return whenOpen(state, (open) => brnSelectStepped({ ...open, guard: BRN_SELECT_UNGUARDED }));
		}
		case 'trigger-focused': {
			return brnSelectStepped({ ...state, itemsWanted: true });
		}
		case 'focus-left': {
			return focusLeft(state);
		}
		case 'key-pressed': {
			return brnSelectKeyPressed(state, event, context);
		}
		case 'key-released': {
			return whenOpen(state, (open) => keyReleased(open, event.key));
		}
		case 'item-hovered': {
			return whenOpen(state, (open) => brnSelectItemHovered(open, event, context));
		}
		case 'items-left': {
			return whenOpen(state, (open) => brnSelectItemsLeft(open, event, context));
		}
		case 'item-pointer-down': {
			return whenOpen(state, (open) => brnSelectItemPointerDown(open, event.key));
		}
		case 'item-dragged': {
			return whenOpen(state, (open) => brnSelectItemDragged(open, event.dy, context));
		}
		case 'item-released': {
			return whenOpen(state, (open) => brnSelectItemReleased(open, event, context));
		}
		case 'item-clicked': {
			return whenOpen(state, (open) => brnSelectItemClicked(open, event, context));
		}
		case 'list-scrolled':
		case 'arrow-hovered':
		case 'arrow-left':
		case 'popup-aligned':
		case 'alignment-refused': {
			return whenOpen(state, (open) => brnSelectPointed(open, event, context));
		}
		case 'scroll-tick-elapsed': {
			return whenOpen(state, (open) => brnSelectScrollTicked(open, event, context));
		}
		case 'autofilled': {
			return autofilled(state, event, context);
		}
		case 'hidden-input-focused': {
			return brnSelectStepped(state, [{ type: 'focus-trigger' }], true);
		}
		case 'destroyed': {
			return brnSelectStepped({ kind: 'destroyed' }, brnSelectTimersStopped(state));
		}
	}
}

export function nextBrnSelectState<Key, Value, Cause>(
	state: BrnSelectState<Key, Value>,
	event: BrnSelectEvent<Key, Value, Cause>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, Cause> {
	switch (state.kind) {
		case 'destroyed': {
			return brnSelectIgnored(state);
		}
		case 'closed':
		case 'open':
		case 'closing': {
			return live(state, event, context);
		}
	}
}
