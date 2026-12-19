import {
	brnFilterHighlighted,
	brnFilterVisibleEntries,
	type BrnFilterContext,
	type BrnFilterMatching,
	type BrnFilterNormalizeQuery,
	type BrnFilterState,
} from '@spartan-ng/brain/filter-next';
import type { BrnCommandFilter, BrnCommandScore } from './brn-command-token';
import type { BrnCommandContext } from './model/brn-command-model';

export function brnCommandMatchingOf(
	filter: BrnCommandFilter | false,
	score: BrnCommandScore | undefined,
): BrnFilterMatching {
	if (filter === false) return { kind: 'off' };
	if (score !== undefined) return { kind: 'score', score };
	return { kind: 'test', test: filter };
}

export function brnCommandListContext(loop: boolean, normalizeQuery: BrnFilterNormalizeQuery): BrnFilterContext {
	return {
		autoHighlight: 'always',
		keepHighlight: true,
		highlightItemOnHover: true,
		loopFocus: loop,
		skipDisabled: true,
		orientation: 'vertical',
		direction: 'ltr',
		limit: null,
		normalizeQuery,
		highlightFollows: 'key',
	};
}

export function brnCommandContextOf(state: BrnFilterState<string>, vimBindings: boolean): BrnCommandContext {
	return {
		vimBindings,
		highlighted: brnFilterHighlighted(state),
		entries: state.kind === 'destroyed' ? [] : state.entries.map((entry) => ({ key: entry.key, text: entry.text })),
		stops: brnFilterVisibleEntries(state, null).map((entry) => ({
			key: entry.key,
			group: entry.group,
			disabled: entry.disabled,
		})),
	};
}

export function brnCommandEntryText(state: BrnFilterState<string>, key: string): string | null {
	return state.kind === 'destroyed' ? null : (state.entries.find((entry) => entry.key === key)?.text ?? null);
}

export function brnCommandEntryKey(state: BrnFilterState<string>, text: string): string | null {
	return state.kind === 'destroyed' ? null : (state.entries.find((entry) => entry.text === text)?.key ?? null);
}
