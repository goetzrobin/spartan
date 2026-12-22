import { brnFilterGroupIsHidden, brnFilterMatched, brnFilterRendered, brnFilterResultEmpty } from './filter-match';
import type { BrnFilterHighlight, BrnFilterNormalizeQuery, BrnFilterState } from './filter-model';
import type { BrnFilterEntry, BrnFilterGroupKey } from './filter-types';
import { BRN_LIST_NO_HIGHLIGHT as BRN_FILTER_NO_HIGHLIGHT } from './list-highlight';

export const brnFilterTrimQuery: BrnFilterNormalizeQuery = (value) => value.trim();

export function brnFilterQuery<Key>(state: BrnFilterState<Key>, normalizeQuery: BrnFilterNormalizeQuery): string {
	switch (state.kind) {
		case 'closed':
		case 'open': {
			return normalizeQuery(state.value);
		}
		case 'closing': {
			return normalizeQuery(state.held);
		}
		case 'destroyed': {
			return '';
		}
	}
}

export function brnFilterInputValue<Key>(state: BrnFilterState<Key>): string {
	switch (state.kind) {
		case 'closed':
		case 'open': {
			return state.value;
		}
		case 'closing': {
			return state.held;
		}
		case 'destroyed': {
			return '';
		}
	}
}

export function brnFilterVisibleEntries<Key>(
	state: BrnFilterState<Key>,
	limit: number | null,
): readonly BrnFilterEntry<Key>[] {
	switch (state.kind) {
		case 'closed':
		case 'open':
		case 'closing': {
			return brnFilterRendered(state.entries, state.result, limit);
		}
		case 'destroyed': {
			return [];
		}
	}
}

export function brnFilterVisibleKeys<Key>(state: BrnFilterState<Key>, limit: number | null): readonly Key[] {
	return brnFilterVisibleEntries(state, limit).map((entry) => entry.key);
}

export function brnFilterItemVisible<Key>(state: BrnFilterState<Key>, key: Key, limit: number | null): boolean {
	return brnFilterVisibleKeys(state, limit).includes(key);
}

export function brnFilterItemMatched<Key>(state: BrnFilterState<Key>, key: Key): boolean {
	switch (state.kind) {
		case 'closed':
		case 'open':
		case 'closing': {
			return brnFilterMatched(state.result, key);
		}
		case 'destroyed': {
			return false;
		}
	}
}

export function brnFilterEmpty<Key>(state: BrnFilterState<Key>): boolean {
	switch (state.kind) {
		case 'closed':
		case 'open':
		case 'closing': {
			return brnFilterResultEmpty(state.entries, state.result);
		}
		case 'destroyed': {
			return false;
		}
	}
}

export function brnFilterGroupHidden<Key>(state: BrnFilterState<Key>, group: BrnFilterGroupKey): boolean {
	switch (state.kind) {
		case 'closed':
		case 'open':
		case 'closing': {
			return brnFilterGroupIsHidden(state.entries, state.groups, state.result, group);
		}
		case 'destroyed': {
			return false;
		}
	}
}

export function brnFilterHighlightOfState<Key>(state: BrnFilterState<Key>): BrnFilterHighlight<Key> {
	switch (state.kind) {
		case 'open':
		case 'closing': {
			return state.highlight;
		}
		case 'closed':
		case 'destroyed': {
			return BRN_FILTER_NO_HIGHLIGHT;
		}
	}
}

export function brnFilterHighlighted<Key>(state: BrnFilterState<Key>): Key | null {
	const highlight = brnFilterHighlightOfState(state);
	switch (highlight.kind) {
		case 'none': {
			return null;
		}
		case 'item': {
			return highlight.key;
		}
	}
}

export function brnFilterInputHighlighted<Key>(state: BrnFilterState<Key>): boolean {
	switch (state.kind) {
		case 'open': {
			return state.inputFocusVisible && (state.modality === 'pointer' || state.highlight.kind === 'none');
		}
		case 'closed':
		case 'closing':
		case 'destroyed': {
			return false;
		}
	}
}

export function brnFilterClearShown<Key>(state: BrnFilterState<Key>): boolean {
	return brnFilterInputValue(state) !== '';
}
