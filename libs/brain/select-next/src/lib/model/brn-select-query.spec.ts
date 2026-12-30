import { describe, expect, it } from 'vitest';
import { brnSelectItemShown, brnSelectNothingMatches, brnSelectQuery } from './brn-select-query';
import {
	after,
	CONTEXT,
	type Context,
	describeCommands,
	type Event,
	listed,
	opened,
	single,
	step,
} from './brn-select-table-fixture.test';

const FILTERABLE: Context = {
	...CONTEXT,
	filterable: true,
	matching: { kind: 'test', test: (text, query) => text.toLowerCase().includes(query.toLowerCase()) },
};

const written = (value: string): Event => ({ type: 'query-written', value });

describe('the query of a filterable select', () => {
	it('is empty in a new select', () => {
		expect(brnSelectQuery(listed(single(null)), FILTERABLE)).toBe('');
	});

	it('reads a controlled query from the context, not from the state', () => {
		const controlled: Context = { ...FILTERABLE, controlledQuery: 'zz' };
		const state = listed(single(null));

		expect(brnSelectQuery(state, controlled)).toBe('zz');
		expect(brnSelectNothingMatches(state, controlled)).toBe(true);
		expect(describeCommands(step(state, { type: 'query-edited', value: 'zz' }, controlled).commands)).toBe('-');
	});

	it('proposes an edit, and changes only when the provider writes it back', () => {
		const state = opened(single(null), FILTERABLE);
		const edited = step(state, { type: 'query-edited', value: 'an' }, FILTERABLE);

		expect(describeCommands(edited.commands)).toBe('propose query "an" input-change');
		expect(brnSelectQuery(edited.state, FILTERABLE)).toBe('');
		expect(brnSelectQuery(step(edited.state, written('an'), FILTERABLE).state, FILTERABLE)).toBe('an');
	});

	it('clears a query with the clear button, and reports the press as handled', () => {
		const state = after(opened(single(null), FILTERABLE), [written('ch')], FILTERABLE);
		const cleared = step(state, { type: 'clear-pressed' }, FILTERABLE);

		expect(describeCommands(cleared.commands)).toBe('propose query "" clear-press');
		expect(cleared.result.handled).toBe(true);
	});

	it('does not clear while the select is disabled', () => {
		const state = after(opened(single(null), FILTERABLE), [written('ch')], FILTERABLE);
		expect(step(state, { type: 'clear-pressed' }, { ...FILTERABLE, disabled: true }).result.decision).toBe('ignored');
	});

	it('drops the highlight when the query changes while open, as Base UI FilterDropdownRootContext.ts:32', () => {
		const state = opened(single('banana'), FILTERABLE);
		const next = step(state, written('ch'), FILTERABLE);

		expect(describeCommands(next.commands)).toBe('lit none@-1 none');
	});

	it('shows only the items whose label matches the trimmed query', () => {
		const state = after(listed(single(null)), [written(' ch ')], FILTERABLE);

		expect(['a', 'b', 'c', 'd'].filter((key) => brnSelectItemShown(state, key, FILTERABLE))).toEqual(['c']);
		expect(brnSelectNothingMatches(state, FILTERABLE)).toBe(false);
		expect(brnSelectNothingMatches(after(state, [written('zz')], FILTERABLE), FILTERABLE)).toBe(true);
	});

	it('shows every item, and is never empty, in a plain select', () => {
		const state = listed(single(null));

		expect(['a', 'b', 'c', 'd'].every((key) => brnSelectItemShown(state, key, CONTEXT))).toBe(true);
		expect(brnSelectNothingMatches(state, CONTEXT)).toBe(false);
		expect(step(state, written('ch'), CONTEXT).result.decision).toBe('ignored');
	});
});
