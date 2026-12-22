import { describe, expect, it } from 'vitest';
import type { Context, Event, State } from './brn-autocomplete-table-fixture.test';
import { added, after, entry, listed, press, starts, step } from './brn-autocomplete-table-fixture.test';

const AUTO: Partial<Context> = { autoHighlight: 'when-filtered' };
const BLURRED: Event = { type: 'input-blurred', to: 'page' };
const FOCUSED: Event = { type: 'input-focused' };

function keyOf(state: State): string | null {
	return state.kind === 'inline' && state.highlight.kind === 'item' ? state.highlight.key : null;
}

describe('autocomplete inline input between blur and focus', () => {
	const waiting = after(
		listed('a'),
		[
			{ type: 'inline-changed', inline: true },
			FOCUSED,
			{ type: 'input-edited', value: 'zu', typed: true, composing: false, cause: 'input' },
			{ type: 'value-changed', value: 'zu' },
			BLURRED,
		],
		AUTO,
	);

	it.each<{ name: string; events: readonly Event[] }>([
		{ name: 'nothing', events: [] },
		{
			name: 'a pointer over an item',
			events: [{ type: 'item-hovered', key: 'a', pointerType: 'mouse', moved: false, cause: 'pointer' }],
		},
		{
			name: 'a pointer that leaves',
			events: [{ type: 'items-left', pointerType: 'mouse', to: 'outside', cause: 'pointer' }],
		},
	])('highlights a late result after $name in between', ({ events }) => {
		const late = after(waiting, [...events, FOCUSED, added(entry('z', 'Zucchini'))], AUTO);
		expect(keyOf(late)).toBe('z');
	});

	it('does not highlight on focus what arrived while the focus was elsewhere', () => {
		const late = after(waiting, [added(entry('z', 'Zucchini')), FOCUSED], AUTO);
		expect(keyOf(late)).toBeNull();
	});

	it('reports a moved highlight once on blur and once on focus, and not again when the order settles', () => {
		const left = step(starts['inline/reordering'], BLURRED);
		const back = step(left.state, FOCUSED);
		const ordered = step(back.state, { type: 'items-ordered', order: ['e', 'a', 'b', 'c', 'd'] });
		expect(back.commands).toContainEqual({ type: 'report-highlight', key: 'a', index: 1, reason: 'none' });
		expect(ordered.commands).toEqual([]);
	});

	it('gives the remembered highlight back over one the pointer set meanwhile, as Base UI does', () => {
		const left = after(starts['inline/focused'], [press('ArrowDown'), BLURRED]);
		const hovered = after(left, [
			{ type: 'item-hovered', key: 'b', pointerType: 'mouse', moved: true, cause: 'pointer' },
		]);
		expect(keyOf(hovered)).toBe('b');
		expect(keyOf(after(hovered, [FOCUSED]))).toBe('a');
	});

	it('reports an item that moved in the list when the focus returns to it before the order settles', () => {
		const hover: Event = { type: 'item-hovered', key: 'a', pointerType: 'mouse', moved: true, cause: 'pointer' };
		const start = after(starts['inline/focused'], [press('ArrowDown'), press('ArrowDown'), BLURRED, hover]);
		const moved = after(start, [added(entry('e', 'Avocado'), ['e', 'a', 'b', 'c', 'd'])]);
		const back = step(moved, FOCUSED);
		expect(back.commands.filter(({ type }) => type === 'report-highlight')).toEqual([
			{ type: 'report-highlight', key: 'a', index: 1, reason: 'none' },
		]);
		const ordered = step(back.state, { type: 'items-ordered', order: ['e', 'a', 'b', 'c', 'd'] });
		expect(ordered.commands).toEqual([]);
	});

	it('reports the remembered highlight once when the list was asked again meanwhile', () => {
		const keeps = { keepHighlight: true, mode: 'none' } as const;
		const hovered = after(
			starts['inline/focused'],
			[
				press('ArrowDown'),
				BLURRED,
				{ type: 'item-hovered', key: 'b', pointerType: 'mouse', moved: true, cause: 'pointer' },
				{ type: 'items-left', pointerType: 'mouse', to: 'outside', cause: 'pointer' },
				{ type: 'value-changed', value: 'x' },
			],
			keeps,
		);
		const back = step(hovered, FOCUSED, keeps);
		expect(back.commands.filter(({ type }) => type === 'report-highlight')).toEqual([
			{ type: 'report-highlight', key: 'a', index: 0, reason: 'none' },
		]);
		const ordered = step(back.state, { type: 'items-ordered', order: ['a', 'b', 'c', 'd'] }, keeps);
		expect(ordered.commands).toEqual([]);
	});
});
