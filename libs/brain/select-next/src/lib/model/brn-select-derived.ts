import type { BrnOpenHighlight } from '@spartan-ng/brain/core';
import type { BrnBehaviorPlacement, BrnTriggerFocused } from '@spartan-ng/brain/popover-next';
import {
	BRN_SELECT_ALIGNMENT_ANCHORED,
	BRN_SELECT_ALIGNMENT_PENDING,
	type BrnSelectAlignment,
	brnSelectAlignmentOwnsPlacement,
} from './brn-select-alignment';
import type { BrnSelectListPart } from './brn-select-list-part';
import type {
	BrnSelectContext,
	BrnSelectEntry,
	BrnSelectLive,
	BrnSelectScrollDirection,
	BrnSelectState,
	BrnSelectedValue,
} from './brn-select-model';
import { brnSelectFirstSelected, brnSelectHasValue, brnSelectIsSelected } from './brn-select-selection';

export function brnSelectIsOpen<Key, Value, List, Mark, Part>(
	state: BrnSelectState<Key, Value, List, Mark, Part>,
): boolean {
	return state.kind === 'open';
}

export function brnSelectEntries<Key, Value, List, Mark, Part>(
	state: BrnSelectState<Key, Value, List, Mark, Part>,
): readonly BrnSelectEntry<Key, Value>[] {
	return state.kind === 'destroyed' ? [] : state.entries;
}

export function brnSelectCurrentValue<Key, Value, List, Mark, Part>(
	state: BrnSelectState<Key, Value, List, Mark, Part>,
): BrnSelectedValue<Value> | null {
	return state.kind === 'destroyed' ? null : state.value;
}

export function brnSelectHighlightedKey<Key, Value, List, Mark, Part>(
	state: BrnSelectState<Key, Value, List, Mark, Part>,
): Key | null {
	switch (state.kind) {
		case 'closed':
		case 'destroyed': {
			return null;
		}
		case 'closing':
		case 'open': {
			return state.highlight.kind === 'item' ? state.highlight.key : null;
		}
	}
}

export function brnSelectHighlightedIndex<Key, Value, List, Mark, Part>(
	state: BrnSelectState<Key, Value, List, Mark, Part>,
): number {
	if (state.kind !== 'open') return -1;
	return state.highlight.kind === 'item' ? state.highlight.index : -1;
}

export function brnSelectAnchor<Key, Value, List, Mark, Part>(
	state: BrnSelectLive<Key, Value, List, Mark, Part>,
	context: BrnSelectContext<Value>,
): Key | null {
	const first = brnSelectFirstSelected(state.entries, state.value, context);
	switch (state.kind) {
		case 'closed':
		case 'closing': {
			return first;
		}
		case 'open': {
			const held = state.entries.find((entry) => entry.key === state.heldAnchor);
			if (held === undefined) return first;
			const keeps = state.value.kind === 'single' || brnSelectIsSelected(state.value, held.value, context);
			return keeps ? held.key : first;
		}
	}
}

export function brnSelectOpenHighlight<Key, Value, List, Mark, Part>(
	state: BrnSelectLive<Key, Value, List, Mark, Part>,
	context: BrnSelectContext<Value>,
): BrnOpenHighlight {
	if (context.openInput !== 'keyboard') return 'none';
	switch (context.openAction) {
		case 'list-navigation': {
			return state.opening;
		}
		case 'activate':
		case 'switch':
		case null: {
			return 'first';
		}
	}
}

export type BrnSelectOpenAnchor<Key> =
	{ readonly kind: 'item'; readonly key: Key } | { readonly kind: BrnOpenHighlight };

export function brnSelectOpenAnchor<Key, Value, List, Mark, Part>(
	state: BrnSelectLive<Key, Value, List, Mark, Part>,
	context: BrnSelectContext<Value>,
): BrnSelectOpenAnchor<Key> {
	const selected = brnSelectAnchor(state, context);
	return selected === null ? { kind: state.opening } : { kind: 'item', key: selected };
}

export function brnSelectSelectedIndex<Key, Value, List, Mark, Part>(
	state: BrnSelectState<Key, Value, List, Mark, Part>,
	context: BrnSelectContext<Value>,
): number {
	if (state.kind === 'destroyed') return -1;
	const anchor = brnSelectAnchor(state, context);
	return anchor === null ? -1 : state.entries.findIndex((entry) => entry.key === anchor);
}

export function brnSelectItemSelected<Key, Value, List, Mark, Part>(
	state: BrnSelectState<Key, Value, List, Mark, Part>,
	key: Key,
	context: BrnSelectContext<Value>,
): boolean {
	if (state.kind === 'destroyed') return false;
	const entry = state.entries.find((candidate) => candidate.key === key);
	return entry !== undefined && brnSelectIsSelected(state.value, entry.value, context);
}

export function brnSelectEntryDisabled<Key, Value>(
	entry: BrnSelectEntry<Key, Value>,
	context: BrnSelectContext<Value>,
): boolean {
	return context.disabled || entry.disabled;
}

export function brnSelectItemDisabled<Key, Value, List, Mark, Part>(
	state: BrnSelectState<Key, Value, List, Mark, Part>,
	key: Key,
	context: BrnSelectContext<Value>,
): boolean {
	if (state.kind === 'destroyed') return false;
	const entry = state.entries.find((candidate) => candidate.key === key);
	return entry !== undefined && brnSelectEntryDisabled(entry, context);
}

export function brnSelectShowsPlaceholder<Key, Value, List, Mark, Part>(
	state: BrnSelectState<Key, Value, List, Mark, Part>,
	context: BrnSelectContext<Value>,
): boolean {
	return state.kind === 'destroyed' || !brnSelectHasValue(state.value, context);
}

export function brnSelectKeepsItemsMounted<Key, Value, List, Mark, Part>(
	state: BrnSelectState<Key, Value, List, Mark, Part>,
	context: BrnSelectContext<Value>,
): boolean {
	if (state.kind === 'destroyed') return false;
	switch (context.itemsMounted) {
		case 'always': {
			return true;
		}
		case 'on-focus': {
			return state.kind !== 'closed' || state.items.kind !== 'unwanted';
		}
		case 'on-open': {
			return false;
		}
	}
}

export function brnSelectItemsMounted<Key, Value, List, Mark, Part>(
	state: BrnSelectState<Key, Value, List, Mark, Part>,
	context: BrnSelectContext<Value>,
): boolean {
	switch (state.kind) {
		case 'destroyed': {
			return false;
		}
		case 'open':
		case 'closing': {
			return true;
		}
		case 'closed': {
			return brnSelectKeepsItemsMounted(state, context);
		}
	}
}

export function brnSelectArrowVisible<Key, Value, List, Mark, Part>(
	state: BrnSelectState<Key, Value, List, Mark, Part>,
	direction: BrnSelectScrollDirection,
): boolean {
	switch (state.kind) {
		case 'closed':
		case 'destroyed': {
			return false;
		}
		case 'open':
		case 'closing': {
			return state.openedBy !== 'touch' && state.arrows[direction];
		}
	}
}

export function brnSelectHidesListScrollbar<Key, Value, List, Mark, Part>(
	state: BrnSelectState<Key, Value, List, Mark, Part>,
): boolean {
	switch (state.kind) {
		case 'destroyed': {
			return false;
		}
		case 'closed': {
			return state.parts.scrollArrows > 0;
		}
		case 'open':
		case 'closing': {
			return state.parts.scrollArrows > 0 && state.openedBy !== 'touch';
		}
	}
}

export function brnSelectAsksForPlacement<Value>(context: BrnSelectContext<Value>): boolean {
	return context.alignItemWithTrigger && !context.filterable;
}

export function brnSelectPlacementClaim<Value>(context: BrnSelectContext<Value>): BrnBehaviorPlacement {
	return brnSelectAsksForPlacement(context) ? 'unless-opened-by-touch' : 'never';
}

export function brnSelectAlignmentOfNextOpen<Value>(context: BrnSelectContext<Value>): BrnSelectAlignment {
	switch (context.popupPlacedBy) {
		case 'behavior': {
			return BRN_SELECT_ALIGNMENT_PENDING;
		}
		case 'engine': {
			return BRN_SELECT_ALIGNMENT_ANCHORED;
		}
	}
}

export function brnSelectAlignsItemWithTrigger<Key, Value, List, Mark, Part>(
	state: BrnSelectState<Key, Value, List, Mark, Part>,
): boolean {
	return state.kind === 'open' && brnSelectAlignmentOwnsPlacement(state.alignment);
}

export function brnSelectTriggerFocus<Key, Value, List, Mark, Part>(
	state: BrnSelectState<Key, Value, List, Mark, Part>,
): BrnTriggerFocused {
	return brnSelectAlignsItemWithTrigger(state) ? 'closes' : 'ignored';
}

export function brnSelectOwnsPlacement<Key, Value, List, Mark, Part>(
	state: BrnSelectState<Key, Value, List, Mark, Part>,
): boolean {
	switch (state.kind) {
		case 'closed':
		case 'destroyed': {
			return false;
		}
		case 'open':
		case 'closing': {
			return brnSelectAlignmentOwnsPlacement(state.alignment);
		}
	}
}

export function brnSelectClosesOnWindowResize<Key, Value, List, Mark, Part>(
	state: BrnSelectState<Key, Value, List, Mark, Part>,
): boolean {
	return brnSelectAlignsItemWithTrigger(state);
}

export function brnSelectRequiresHiddenValue<Key, Value, List, Mark, Part>(
	state: BrnSelectState<Key, Value, List, Mark, Part>,
	required: boolean,
	context: BrnSelectContext<Value>,
): boolean {
	if (state.kind === 'destroyed') return false;
	return required && !(state.value.kind === 'multiple' && brnSelectHasValue(state.value, context));
}

export function brnSelectListOf<Key, Value, List, Mark, Part>(
	state: BrnSelectState<Key, Value, List, Mark, Part>,
): BrnSelectListPart<List> {
	switch (state.kind) {
		case 'destroyed': {
			return { kind: 'none' };
		}
		case 'closed':
		case 'open':
		case 'closing': {
			return state.list;
		}
	}
}

export function brnSelectLabelled<Key, Value, List, Mark, Part>(
	state: BrnSelectState<Key, Value, List, Mark, Part>,
): boolean {
	return state.kind !== 'destroyed' && state.parts.labels > 0;
}
