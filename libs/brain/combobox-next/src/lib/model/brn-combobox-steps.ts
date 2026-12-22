import type { BrnPointerType } from '@spartan-ng/brain/core';
import { BRN_LIST_NO_HIGHLIGHT, brnListHighlightOf } from '@spartan-ng/brain/core/pure';
import type { BrnFilterPointerExit } from '@spartan-ng/brain/filter-next';
import type { BrnSelectedValue } from '@spartan-ng/brain/select-next';
import { brnComboboxChipKeyPressed } from './brn-combobox-chip-keys';
import { brnComboboxHiddenInputAutofilled, brnComboboxHiddenInputFocused } from './brn-combobox-hidden-input';
import {
	brnComboboxComposing,
	brnComboboxInputEdited,
	brnComboboxInputValueChanged,
	brnComboboxKeyPressed,
} from './brn-combobox-input';
import {
	brnComboboxInputAreaPressed,
	brnComboboxInputPressed,
	brnComboboxTriggerKeyPressed,
} from './brn-combobox-input-area';
import { brnComboboxInputRegistered, brnComboboxRestingInputMode } from './brn-combobox-input-mode';
import {
	BRN_COMBOBOX_LIST_SETTLE,
	brnComboboxListEnterPressed,
	brnComboboxListed,
	brnComboboxSettled,
} from './brn-combobox-list';
import {
	BRN_COMBOBOX_CONSUMED,
	type BrnComboboxContext,
	type BrnComboboxEvent,
	type BrnComboboxLive,
	type BrnComboboxOpen,
	type BrnComboboxPick,
	type BrnComboboxState,
	type BrnComboboxStep,
	brnComboboxRequesting,
	brnComboboxStepped,
	brnComboboxUnchanged,
} from './brn-combobox-model';
import { brnComboboxAutofillSettled, brnComboboxForced, brnComboboxListPresent } from './brn-combobox-mount';
import { brnComboboxOpeningAnswered } from './brn-combobox-opening';
import { brnComboboxPickDisarmed, brnComboboxPickOf, brnComboboxPressedCause } from './brn-combobox-pick';
import { brnComboboxPopupClosed, brnComboboxPopupHidden, brnComboboxPopupOpened } from './brn-combobox-popup';
import { brnComboboxRenderedOf } from './brn-combobox-query';
import { brnComboboxChipRemovePressed } from './brn-combobox-removal';
import { brnComboboxSeeded } from './brn-combobox-seed';
import {
	brnComboboxClearPressed,
	brnComboboxItemBlocked,
	brnComboboxItemPressed,
	brnComboboxModeChanged,
	brnComboboxValueChanged,
	brnComboboxValueSettled,
} from './brn-combobox-selection';

type Live<Key, Value, Cause> = BrnComboboxLive<Key, Value, Cause>;
type Open<Key, Value, Cause> = BrnComboboxOpen<Key, Value, Cause>;
type Step<Key, Value, Cause> = BrnComboboxStep<Key, Value, Cause>;

export function brnInitialComboboxState<Key, Value, Cause>(
	value: BrnSelectedValue<Value>,
	inputValue: string | null,
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxState<Key, Value, Cause> {
	return {
		kind: 'closed',
		entries: [],
		value,
		inputValue: inputValue ?? '',
		inputMode: brnComboboxRestingInputMode('in-popup', value, context),
		pending: { kind: 'none' },
		inputPlacement: 'in-popup',
		mount: 'on-demand',
		list: 'absent',
		autofill: { kind: 'none' },
		opening: 'none',
	};
}

function whenOpen<Key, Value, Cause>(
	state: Live<Key, Value, Cause>,
	step: (open: Open<Key, Value, Cause>) => Step<Key, Value, Cause>,
): Step<Key, Value, Cause> {
	switch (state.kind) {
		case 'open': {
			return step(state);
		}
		case 'closed':
		case 'closing': {
			return brnComboboxUnchanged(state);
		}
	}
}

function hovered<Key, Value, Cause>(
	state: Open<Key, Value, Cause>,
	event: Extract<BrnComboboxEvent<Key, Value, Cause>, { readonly type: 'item-hovered' }>,
	context: BrnComboboxContext<Key, Value>,
): Step<Key, Value, Cause> {
	if (!event.moved) return brnComboboxUnchanged(state);
	const pointed: Open<Key, Value, Cause> = { ...state, modality: 'pointer' };
	if (!context.highlightItemOnHover) return brnComboboxStepped(pointed);
	const highlight = brnListHighlightOf(brnComboboxRenderedOf(state, context), event.key, 'pointer');
	if (highlight.kind === 'none') return brnComboboxStepped(pointed);
	return brnComboboxSettled(state, { ...pointed, highlight }, context, BRN_COMBOBOX_LIST_SETTLE);
}

function brnComboboxPointerLeftList(pointerType: BrnPointerType, to: BrnFilterPointerExit): boolean {
	return pointerType !== 'touch' && to === 'outside';
}

function brnComboboxHoverOwnsHighlight<Key, Value, Cause>(
	state: Open<Key, Value, Cause>,
	context: BrnComboboxContext<Key, Value>,
): boolean {
	return (
		state.modality === 'pointer' &&
		state.highlight.kind === 'item' &&
		context.highlightItemOnHover &&
		!context.keepHighlight
	);
}

function left<Key, Value, Cause>(
	state: Open<Key, Value, Cause>,
	event: Extract<BrnComboboxEvent<Key, Value, Cause>, { readonly type: 'items-left' }>,
	context: BrnComboboxContext<Key, Value>,
): Step<Key, Value, Cause> {
	if (!brnComboboxPointerLeftList(event.pointerType, event.to)) return brnComboboxUnchanged(state);
	if (!brnComboboxHoverOwnsHighlight(state, context)) return brnComboboxUnchanged(state);
	return brnComboboxSettled(state, { ...state, highlight: BRN_LIST_NO_HIGHLIGHT }, context, {
		cause: 'list',
		opening: 'none',
		clearedBy: 'pointer',
	});
}

function live<Key, Value, Cause>(
	state: Live<Key, Value, Cause>,
	event: BrnComboboxEvent<Key, Value, Cause>,
	pick: BrnComboboxPick<Key, Cause>,
	context: BrnComboboxContext<Key, Value>,
): Step<Key, Value, Cause> {
	switch (event.type) {
		case 'item-added':
		case 'item-changed':
		case 'item-removed':
		case 'matching-changed':
		case 'collection-changed':
		case 'labels-changed': {
			return brnComboboxListed(state, event, context);
		}
		case 'value-changed': {
			if (event.value.kind !== state.value.kind) return brnComboboxUnchanged(state);
			return brnComboboxValueChanged(state, event.value, context);
		}
		case 'mode-changed': {
			return brnComboboxModeChanged(state, event.value, context);
		}
		case 'value-settled': {
			return brnComboboxValueSettled(state, event.taken, context);
		}
		case 'input-value-changed': {
			return brnComboboxInputValueChanged(state, event.value, event.reason, event.typed, context);
		}
		case 'input-value-seeded': {
			return brnComboboxSeeded(state, event.value, context);
		}
		case 'input-value-input-changed': {
			if (event.value === state.inputValue) return brnComboboxUnchanged(state);
			return brnComboboxInputValueChanged(state, event.value, 'none', false, context);
		}
		case 'input-edited': {
			if (event.composing) return brnComboboxComposing<Key, Value, Cause>(state, event.value, context);
			return brnComboboxInputEdited(state, event.value, event.typed, event.cause, context);
		}
		case 'composition-ended': {
			return brnComboboxInputEdited(state, event.value, true, event.cause, context);
		}
		case 'key-pressed': {
			return brnComboboxKeyPressed(state, event, context);
		}
		case 'input-registered': {
			return brnComboboxInputRegistered(state, event.placement, context);
		}
		case 'input-pressed': {
			return brnComboboxInputPressed<Key, Value, Cause>(state, context);
		}
		case 'trigger-pressed': {
			if (context.disabled || context.readOnly) return brnComboboxUnchanged(state);
			return brnComboboxStepped(state, [{ type: 'focus-input' }]);
		}
		case 'input-area-pressed': {
			return brnComboboxInputAreaPressed(state, context);
		}
		case 'trigger-key-pressed': {
			return brnComboboxTriggerKeyPressed(state, event.key, event.triggerDisabled, context);
		}
		case 'trigger-approached': {
			if (context.disabled) return brnComboboxUnchanged(state);
			const forced = brnComboboxForced(state);
			return forced.state === state ? brnComboboxUnchanged(state) : brnComboboxStepped(forced.state, forced.commands);
		}
		case 'item-hovered': {
			return whenOpen(state, (open) => hovered(open, event, context));
		}
		case 'items-left': {
			return whenOpen(state, (open) => left(open, event, context));
		}
		case 'item-pressed': {
			if (brnComboboxItemBlocked(state, event.key, context))
				return brnComboboxStepped(state, [], BRN_COMBOBOX_CONSUMED);
			const cause = brnComboboxPressedCause(pick, event.key, event.cause);
			return whenOpen(state, (open) => brnComboboxItemPressed(open, event.key, cause, context));
		}
		case 'item-link-pressed': {
			if (event.target === 'page' || state.kind !== 'open') return brnComboboxUnchanged(state);
			return brnComboboxRequesting(brnComboboxUnchanged<Key, Value, Cause>(state), {
				kind: 'item-press-close',
				cause: brnComboboxPressedCause(pick, event.key, event.cause),
			});
		}
		case 'list-enter-pressed': {
			return brnComboboxListEnterPressed(state, event.cause, context);
		}
		case 'hidden-input-autofilled': {
			return brnComboboxHiddenInputAutofilled(state, event.value, event.cause, context);
		}
		case 'hidden-input-focused': {
			return brnComboboxHiddenInputFocused(state);
		}
		case 'clear-pressed': {
			return brnComboboxClearPressed(state, event.cause, context);
		}
		case 'chip-remove-pressed': {
			return brnComboboxChipRemovePressed(state, event, context);
		}
		case 'chip-key-pressed': {
			return brnComboboxChipKeyPressed(state, event.press, context);
		}
		case 'list-rendered': {
			return brnComboboxListPresent(state, 'rendered');
		}
		case 'list-removed': {
			return brnComboboxListPresent(state, 'absent');
		}
		case 'list-changes-rendered': {
			return brnComboboxListPresent(state, state.list === 'rendering' ? 'rendered' : state.list);
		}
		case 'popup-opened': {
			return brnComboboxPopupOpened(state, event.modality, context);
		}
		case 'popup-closed': {
			return brnComboboxPopupClosed(state, context);
		}
		case 'popup-hidden': {
			return brnComboboxPopupHidden(state, context);
		}
		case 'destroyed': {
			return brnComboboxStepped({ kind: 'destroyed' });
		}
	}
}

function inputApplied<Key, Value, Cause>(
	step: Step<Key, Value, Cause>,
	context: BrnComboboxContext<Key, Value>,
): Step<Key, Value, Cause> {
	if (context.inputValue.kind === 'given') return step;
	return step.commands.reduce<Step<Key, Value, Cause>>((current, command) => {
		if (command.type !== 'propose-input-value' || current.state.kind === 'destroyed') return current;
		if (command.reason === 'input-clear' && command.value === current.state.inputValue) return current;
		const applied = brnComboboxInputValueChanged<Key, Value, Cause>(
			current.state,
			command.value,
			command.reason,
			command.typed,
			context,
		);
		return { ...current, state: applied.state, commands: [...current.commands, ...applied.commands] };
	}, step);
}

export function nextBrnComboboxState<Key, Value, Cause>(
	state: BrnComboboxState<Key, Value, Cause>,
	event: BrnComboboxEvent<Key, Value, Cause>,
	context: BrnComboboxContext<Key, Value>,
): Step<Key, Value, Cause> {
	switch (state.kind) {
		case 'destroyed': {
			return brnComboboxUnchanged(state);
		}
		case 'closed':
		case 'open':
		case 'closing': {
			const answered = brnComboboxPickDisarmed(brnComboboxOpeningAnswered(state, event));
			const step = live(answered, event, brnComboboxPickOf(state), context);
			return inputApplied(brnComboboxAutofillSettled(step, event, context), context);
		}
	}
}
