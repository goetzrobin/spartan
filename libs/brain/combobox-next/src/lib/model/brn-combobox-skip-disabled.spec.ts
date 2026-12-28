import { describe, expect, it } from 'vitest';
import { brnComboboxHighlightOf } from './brn-combobox-list';
import { columns } from './brn-combobox-table-columns.test';
import { after } from './brn-combobox-table-fixture.test';
import { starts } from './brn-combobox-table-starts.test';

function highlightsAfter(arrow: 'key-pressed' | 'key-pressed/up', skipDisabledItems: boolean): (string | null)[] {
	const { event } = columns[arrow];
	return [1, 2, 3].map((presses) => {
		const events = Array.from({ length: presses }, () => event);
		const highlight = brnComboboxHighlightOf(after(starts.open, events, { skipDisabledItems }));
		return highlight.kind === 'item' ? highlight.key : null;
	});
}

describe('combobox arrows next to a disabled last item', () => {
	it('stops on the disabled item without skipDisabledItems', () => {
		expect(highlightsAfter('key-pressed', false)).toEqual(['c', 'd', null]);
		expect(highlightsAfter('key-pressed/up', false)).toEqual(['a', null, 'd']);
	});

	it('goes past the disabled item with skipDisabledItems', () => {
		expect(highlightsAfter('key-pressed', true)).toEqual(['c', null, 'a']);
		expect(highlightsAfter('key-pressed/up', true)).toEqual(['a', null, 'c']);
	});
});
