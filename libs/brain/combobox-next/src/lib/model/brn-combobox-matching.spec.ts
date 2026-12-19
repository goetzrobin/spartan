import type { BrnFilterResult } from '@spartan-ng/brain/filter-next';
import { describe, expect, it } from 'vitest';
import { brnComboboxItemVisible, brnComboboxListEmpty } from './brn-combobox-derived';
import { CONTEXT, type Entry, type Key, after, listed, opened, single } from './brn-combobox-table-fixture.test';

function startsWith(entries: readonly Entry[], query: string): BrnFilterResult<Key> {
	const lower = query.toLocaleLowerCase();
	const keys = entries.filter((entry) => entry.label.toLocaleLowerCase().startsWith(lower)).map((entry) => entry.key);
	return { kind: 'matched', keys, sorted: false };
}

const typed = { type: 'input-value-changed', value: 'an', reason: 'input-change', typed: true } as const;

describe('combobox matching is derived from the context', () => {
	it('shows the items the current match function accepts without a matching-changed event', () => {
		const state = after(listed(single(null)), [typed]);
		expect(brnComboboxItemVisible(state, 'b', CONTEXT)).toBe(true);
		expect(brnComboboxItemVisible(state, 'b', { ...CONTEXT, match: startsWith })).toBe(false);
	});

	it('follows a new limit without a matching-changed event', () => {
		const state = opened(single(null));
		expect(brnComboboxItemVisible(state, 'c', CONTEXT)).toBe(true);
		expect(brnComboboxItemVisible(state, 'c', { ...CONTEXT, limit: 2 })).toBe(false);
	});

	it('reports an empty list as soon as the match function accepts nothing', () => {
		const state = after(listed(single(null)), [typed]);
		expect(brnComboboxListEmpty(state, CONTEXT)).toBe(false);
		expect(
			brnComboboxListEmpty(state, { ...CONTEXT, match: () => ({ kind: 'matched', keys: [], sorted: false }) }),
		).toBe(true);
	});

	it('keeps no match result in the state', () => {
		const state = after(listed(single(null)), [typed]);
		expect(Object.keys(state)).not.toContain('result');
	});
});
