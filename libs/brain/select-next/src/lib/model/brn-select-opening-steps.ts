import { brnSelectAnchoredHighlight, brnSelectHighlightCommands } from './brn-select-highlight';
import {
	type BrnSelectContext,
	type BrnSelectedValue,
	type BrnSelectLive,
	type BrnSelectOpen,
	type BrnSelectStep,
	brnSelectIgnored,
	brnSelectStepped,
} from './brn-select-model';
import { brnSelectFirstSelected } from './brn-select-selection';

type Open<Key, Value, List, Mark, Part> = BrnSelectOpen<Key, Value, List, Mark, Part>;

export function brnSelectValueWhileOpen<Key, Value, List, Mark, Part, Cause>(
	state: Open<Key, Value, List, Mark, Part>,
	value: BrnSelectedValue<Value>,
	context: BrnSelectContext<Value>,
): BrnSelectStep<Key, Value, List, Mark, Part, Cause> {
	switch (state.phase.kind) {
		case 'settled': {
			return brnSelectStepped({ ...state, value });
		}
		case 'entering': {
			const heldAnchor = brnSelectFirstSelected(state.entries, value, context);
			const next: Open<Key, Value, List, Mark, Part> = { ...state, value, heldAnchor };
			if (!state.anchored) return brnSelectStepped(next);
			const highlight = brnSelectAnchoredHighlight(next, state.highlight, context);
			return brnSelectStepped(
				{ ...next, highlight },
				brnSelectHighlightCommands<Key, Value, List, Mark, Part, Cause>(state.highlight, highlight, 'none', context),
			);
		}
	}
}

export function brnSelectOpeningSettled<Key, Value, List, Mark, Part, Cause>(
	state: BrnSelectLive<Key, Value, List, Mark, Part>,
	opening: number,
): BrnSelectStep<Key, Value, List, Mark, Part, Cause> {
	switch (state.kind) {
		case 'closed':
		case 'closing': {
			return brnSelectIgnored(state);
		}
		case 'open': {
			switch (state.phase.kind) {
				case 'entering': {
					if (state.phase.opening !== opening) return brnSelectIgnored(state);
					return brnSelectStepped({ ...state, phase: { kind: 'settled' } });
				}
				case 'settled': {
					return brnSelectIgnored(state);
				}
			}
		}
	}
}
