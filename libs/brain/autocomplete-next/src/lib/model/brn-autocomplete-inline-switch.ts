import { BRN_LIST_NO_HIGHLIGHT, brnListHighlightCommands } from '@spartan-ng/brain/core/pure';
import { brnAutocompleteFocusOf, brnAutocompleteInlineFocusFrom } from './brn-autocomplete-focus';
import {
	BRN_AUTOCOMPLETE_NOT_CLICKING,
	BRN_AUTOCOMPLETE_REINDEX_SETTLED,
	brnAutocompleteBaseOf,
	brnAutocompleteStepped,
	type BrnAutocompleteClosed,
	type BrnAutocompleteCommand,
	type BrnAutocompleteContext,
	type BrnAutocompleteInline,
	type BrnAutocompleteInlinePopup,
	type BrnAutocompleteLive,
	type BrnAutocompleteStep,
} from './brn-autocomplete-model';
import { brnAutocompletePopupOpened } from './brn-autocomplete-popup';
import { brnAutocompleteReindexFlushed } from './brn-autocomplete-reindex';

type Inline<Key, Value, Cause> = BrnAutocompleteInline<Key, Value, Cause>;
type Live<Key, Value, Cause> = BrnAutocompleteLive<Key, Value, Cause>;

export const BRN_AUTOCOMPLETE_INLINE_POPUP_CLOSED: BrnAutocompleteInlinePopup = { kind: 'closed' };

export function brnAutocompleteInlineEntered<Key, Value, Cause>(
	state: Live<Key, Value, Cause>,
	inline: boolean,
): BrnAutocompleteStep<Key, Value, Cause> {
	if (!inline) return brnAutocompleteStepped(state);
	const entered = (
		highlight: Inline<Key, Value, Cause>['highlight'],
		carried: Pick<Inline<Key, Value, Cause>, 'modality' | 'pick'>,
		commands: readonly BrnAutocompleteCommand<Key, Cause>[],
	): BrnAutocompleteStep<Key, Value, Cause> =>
		brnAutocompleteStepped<Key, Value, Cause>(
			{
				kind: 'inline',
				popup: BRN_AUTOCOMPLETE_INLINE_POPUP_CLOSED,
				...brnAutocompleteBaseOf(state),
				highlight,
				focus: brnAutocompleteInlineFocusFrom(state.focus),
				modality: carried.modality,
				pick: carried.pick,
				reindex: BRN_AUTOCOMPLETE_REINDEX_SETTLED,
			},
			commands,
		);
	const fresh: Pick<Inline<Key, Value, Cause>, 'modality' | 'pick'> = {
		modality: 'pointer',
		pick: BRN_AUTOCOMPLETE_NOT_CLICKING,
	};
	switch (state.kind) {
		case 'closed': {
			return entered(BRN_LIST_NO_HIGHLIGHT, fresh, []);
		}
		case 'open': {
			return entered(
				state.highlight,
				{ modality: state.modality, pick: state.pick },
				brnAutocompleteReindexFlushed<Key, Cause>(state.reindex, state.highlight),
			);
		}
		case 'closing': {
			return entered(state.highlight, fresh, []);
		}
	}
}

function leftClosed<Key, Value, Cause>(
	state: Inline<Key, Value, Cause>,
): {
	readonly state: BrnAutocompleteClosed<Key, Value, Cause>;
	readonly commands: readonly BrnAutocompleteCommand<Key, Cause>[];
} {
	return {
		state: {
			kind: 'closed',
			...brnAutocompleteBaseOf(state),
			focus: brnAutocompleteFocusOf(state.focus),
			typing: 'idle',
			completion: '',
			opening: 'none',
		},
		commands: [
			...brnAutocompleteReindexFlushed<Key, Cause>(state.reindex, state.highlight),
			...brnListHighlightCommands(state.highlight, BRN_LIST_NO_HIGHLIGHT, 'none'),
		],
	};
}

export function brnAutocompleteInlineLeft<Key, Value, Cause>(
	state: Inline<Key, Value, Cause>,
	context: BrnAutocompleteContext<Key, Value>,
): Pick<BrnAutocompleteStep<Key, Value, Cause>, 'state' | 'commands'> {
	const left = leftClosed(state);
	switch (state.popup.kind) {
		case 'closed': {
			return left;
		}
		case 'open': {
			const opened = brnAutocompletePopupOpened<Key, Value, Cause>(left.state, state.popup.modality, context);
			return { state: opened.state, commands: [...left.commands, ...opened.commands] };
		}
	}
}
