import {
	BRN_SELECT_HANDLED,
	type BrnSelectCommand,
	type BrnSelectContext,
	type BrnSelectEvent,
	type BrnSelectLive,
	type BrnSelectOpen,
	type BrnSelectState,
	type BrnSelectStep,
	brnSelectUnchanged,
} from './brn-select-model';
import { brnSelectClosed, brnSelectHidden, brnSelectOpened, brnSelectTimersStopped } from './brn-select-popup';
import {
	BRN_SELECT_UNGUARDED,
	brnSelectItemClicked,
	brnSelectItemDragged,
	brnSelectItemPointerDown,
	brnSelectItemReleased,
	brnSelectPressReleased,
} from './brn-select-press';
import { BRN_SELECT_NO_ARROWS } from './brn-select-scroll';
import { brnSelectPointed, brnSelectScrollTicked } from './brn-select-scroll-steps';
import {
	brnSelectAnchorWhileOpen,
	brnSelectAutofillMatch,
	brnSelectFirstSelected,
	brnSelectOrphanRepair,
} from './brn-select-selection';
import { brnSelectTypeaheadSettled, brnSelectTyped } from './brn-select-typing';

type Live<Key, Value> = BrnSelectLive<Key, Value>;
type Open<Key, Value> = BrnSelectOpen<Key, Value>;
type Commands<Key, Value> = readonly BrnSelectCommand<Key, Value>[];

function withCommands<Key, Value>(state: Live<Key, Value>, commands: Commands<Key, Value>): BrnSelectStep<Key, Value> {
	return { ...brnSelectUnchanged(state), commands };
}

function whenOpen<Key, Value>(
	state: Live<Key, Value>,
	step: (open: Open<Key, Value>) => BrnSelectStep<Key, Value>,
): BrnSelectStep<Key, Value> {
	switch (state.kind) {
		case 'open': {
			return step(state);
		}
		case 'closed':
		case 'closing': {
			return brnSelectUnchanged(state);
		}
	}
}

function anchored<Key, Value>(state: Live<Key, Value>, context: BrnSelectContext<Value>): Live<Key, Value> {
	switch (state.kind) {
		case 'open': {
			return { ...state, anchor: brnSelectAnchorWhileOpen(state.entries, state.value, state.anchor, context) };
		}
		case 'closed':
		case 'closing': {
			return { ...state, anchor: brnSelectFirstSelected(state.entries, state.value, context) };
		}
	}
}

function settled<Key, Value>(
	before: Live<Key, Value>,
	after: Live<Key, Value>,
	commands: Commands<Key, Value>,
): BrnSelectStep<Key, Value> {
	return withCommands(brnSelectTypeaheadSettled(before, after), commands);
}

function itemsChanged<Key, Value>(
	state: Live<Key, Value>,
	event: Extract<BrnSelectEvent<Key, Value>, { readonly type: 'items-changed' }>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value> {
	const listed = anchored({ ...state, entries: event.entries }, context);
	const cleared =
		listed.kind === 'open' && listed.alignment === 'item' ? { ...listed, arrows: BRN_SELECT_NO_ARROWS } : listed;
	return settled(state, cleared, brnSelectOrphanRepair(state, event.entries, context));
}

function valueChanged<Key, Value>(
	state: Live<Key, Value>,
	event: Extract<BrnSelectEvent<Key, Value>, { readonly type: 'value-changed' }>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value> {
	switch (state.kind) {
		case 'open': {
			return brnSelectUnchanged({ ...state, value: event.value });
		}
		case 'closed':
		case 'closing': {
			return settled(state, anchored({ ...state, value: event.value }, context), []);
		}
	}
}

function autofilled<Key, Value>(
	state: Live<Key, Value>,
	text: string,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value> {
	if (context.disabled || context.readOnly) return brnSelectUnchanged(state);
	const wanted: Live<Key, Value> = { ...state, itemsWanted: true };
	const match = state.value.kind === 'multiple' ? null : brnSelectAutofillMatch(state.entries, text, context);
	if (match === null) return brnSelectUnchanged(wanted);
	return withCommands(wanted, [
		{ type: 'propose-change', value: { kind: 'single', value: match.value }, cause: 'none', toggled: null },
	]);
}

function aligned<Key, Value>(state: Live<Key, Value>): boolean {
	return state.kind === 'open' && state.alignment === 'item';
}

function live<Key, Value>(
	state: Live<Key, Value>,
	event: BrnSelectEvent<Key, Value>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value> {
	switch (event.type) {
		case 'items-changed': {
			return itemsChanged(state, event, context);
		}
		case 'value-changed': {
			return valueChanged(state, event, context);
		}
		case 'inputs-changed': {
			return settled(state, anchored(state, context), []);
		}
		case 'popup-opened': {
			return brnSelectOpened(state, event, context);
		}
		case 'popup-closed': {
			return whenOpen(state, (open) => brnSelectClosed(open, event, context));
		}
		case 'popup-hidden': {
			return brnSelectHidden(state);
		}
		case 'selection-guard-elapsed': {
			return whenOpen(state, (open) => brnSelectUnchanged({ ...open, guard: BRN_SELECT_UNGUARDED }));
		}
		case 'press-released': {
			return whenOpen(state, (open) => brnSelectPressReleased(open, event.over));
		}
		case 'trigger-focused': {
			const wanted: Live<Key, Value> = { ...state, itemsWanted: true };
			return aligned(state)
				? withCommands(wanted, [{ type: 'request-close', reason: 'none' }])
				: brnSelectUnchanged(wanted);
		}
		case 'focus-left': {
			return brnSelectUnchanged({ ...state, typeahead: null });
		}
		case 'typed': {
			return brnSelectTyped(state, event, context);
		}
		case 'item-pointer-down': {
			return whenOpen(state, (open) => brnSelectItemPointerDown(open, event.key));
		}
		case 'item-dragged': {
			return whenOpen(state, (open) => brnSelectItemDragged(open, event.dy, context));
		}
		case 'item-released': {
			return whenOpen(state, (open) => brnSelectItemReleased(open, event.key, event.pointerType, context));
		}
		case 'item-clicked': {
			return whenOpen(state, (open) => brnSelectItemClicked(open, event.key, event.click, context));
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
		case 'window-resized': {
			return aligned(state)
				? withCommands(state, [{ type: 'request-close', reason: 'window-resize' }])
				: brnSelectUnchanged(state);
		}
		case 'autofilled': {
			return autofilled(state, event.text, context);
		}
		case 'hidden-input-focused': {
			return { state, commands: [{ type: 'focus-trigger' }], result: BRN_SELECT_HANDLED };
		}
		case 'destroyed': {
			return { ...brnSelectUnchanged<Key, Value>({ kind: 'destroyed' }), commands: brnSelectTimersStopped(state) };
		}
	}
}

export function nextBrnSelectState<Key, Value>(
	state: BrnSelectState<Key, Value>,
	event: BrnSelectEvent<Key, Value>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value> {
	switch (state.kind) {
		case 'destroyed': {
			return brnSelectUnchanged(state);
		}
		case 'closed':
		case 'open':
		case 'closing': {
			return live(state, event, context);
		}
	}
}
