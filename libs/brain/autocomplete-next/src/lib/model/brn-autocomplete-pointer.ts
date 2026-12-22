import type { BrnPointerType } from '@spartan-ng/brain/core';
import { BRN_LIST_NO_HIGHLIGHT, brnListHighlightCommands, brnListHighlightOf } from '@spartan-ng/brain/core/pure';
import type { BrnFilterPointerExit } from '@spartan-ng/brain/filter-next';
import { brnAutocompleteHighlightWith } from './brn-autocomplete-highlight';
import { brnAutocompleteRenderedOf, brnAutocompleteSettled } from './brn-autocomplete-list';
import {
	type BrnAutocompleteContext,
	type BrnAutocompleteEvent,
	type BrnAutocompleteOpen,
	type BrnAutocompleteStep,
	brnAutocompleteStepped,
} from './brn-autocomplete-model';
import { BRN_AUTOCOMPLETE_HELD_SETTLE } from './brn-autocomplete-settle';

type Open<Key, Value, Cause> = BrnAutocompleteOpen<Key, Value, Cause>;
type Step<Key, Value, Cause> = BrnAutocompleteStep<Key, Value, Cause>;
type Context<Key, Value> = BrnAutocompleteContext<Key, Value>;
type Of<Key, Value, Cause, Type> = Extract<BrnAutocompleteEvent<Key, Value, Cause>, { readonly type: Type }>;

export function brnAutocompleteHovered<Key, Value, Cause>(
	state: Open<Key, Value, Cause>,
	event: Of<Key, Value, Cause, 'item-hovered'>,
	context: Context<Key, Value>,
): Step<Key, Value, Cause> {
	if (!event.moved) return brnAutocompleteStepped(state);
	const pointed: Open<Key, Value, Cause> = { ...state, modality: 'pointer' };
	if (!context.highlightItemOnHover) return brnAutocompleteStepped(pointed);
	const highlight = brnListHighlightOf(brnAutocompleteRenderedOf(state, context), event.key, 'pointer');
	if (highlight.kind === 'none') return brnAutocompleteStepped(pointed);
	return brnAutocompleteSettled(
		state,
		{ ...pointed, highlight: brnAutocompleteHighlightWith(highlight, 'user') },
		context,
		BRN_AUTOCOMPLETE_HELD_SETTLE,
	);
}

function pointerLeftList(pointerType: BrnPointerType, to: BrnFilterPointerExit): boolean {
	return pointerType !== 'touch' && to === 'outside';
}

export function brnAutocompleteLeft<Key, Value, Cause>(
	state: Open<Key, Value, Cause>,
	event: Of<Key, Value, Cause, 'items-left'>,
	context: Context<Key, Value>,
): Step<Key, Value, Cause> {
	const hoverOwns = state.highlight.kind === 'item' && state.highlight.reason === 'pointer' && !context.keepHighlight;
	if (!pointerLeftList(event.pointerType, event.to) || !hoverOwns) return brnAutocompleteStepped(state);
	return brnAutocompleteStepped(
		{ ...state, highlight: BRN_LIST_NO_HIGHLIGHT },
		brnListHighlightCommands(state.highlight, BRN_LIST_NO_HIGHLIGHT, 'pointer'),
	);
}

export function brnAutocompletePointed<Key, Value, Cause>(
	step: Step<Key, Value, Cause>,
	cause: Cause,
): Step<Key, Value, Cause> {
	return {
		...step,
		commands: step.commands.map((command) =>
			command.type === 'report-highlight' ? { ...command, type: 'report-pointer-highlight', cause } : command,
		),
	};
}
