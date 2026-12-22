import { describe, expect, it } from 'vitest';
import {
	CONTEXT,
	type Context,
	describeCommands,
	type Event,
	listed,
	type Mark,
	marked,
	single,
	starts,
	type State,
	step,
} from './brn-select-table-fixture.test';

function counting(): { readonly context: Partial<Context>; readonly calls: () => number } {
	const seen: unknown[] = [];
	return {
		context: {
			isItemEqualToValue: (item, value) => {
				seen.push(item);
				return CONTEXT.isItemEqualToValue(item, value);
			},
		},
		calls: () => seen.length,
	};
}

const unrelated: readonly Event[] = [
	{ type: 'item-entered', key: 'a', pointerType: 'mouse' },
	{ type: 'item-dragged', dy: CONTEXT.dragThresholdPx },
	{ type: 'selection-guard-elapsed' },
	{ type: 'item-hovered', key: 'c', pointerType: 'mouse', moved: true },
	{ type: 'focus-left' },
];

describe('selection notices', () => {
	it.each(unrelated)(
		'does not compare any item when $type leaves value, items and indicators as they were',
		(event) => {
			const open: State = starts['open/ready'];
			const counted = counting();

			const result = step(open, event, counted.context);

			expect(counted.calls()).toBe(0);
			expect(describeCommands(result.commands)).not.toContain('selection');
		},
	);

	it('still tells every indicator whose item changed when the value changes', () => {
		const result = step(marked(listed(single('banana'))), {
			type: 'value-changed',
			value: single('cherry'),
			source: 'written',
		});

		expect(describeCommands(result.commands)).toBe('selection -b +c');
	});

	it('tells the indicator of an item whose value changes into the selection', () => {
		const result = step(marked(listed(single('banana'))), {
			type: 'item-changed',
			entry: { key: 'c', value: 'banana', label: 'Cherry', disabled: false },
			follows: () => false,
		});

		expect(describeCommands(result.commands)).toContain('selection +c');
	});

	it('answers a new indicator with its own item only', () => {
		const start = listed(single('banana'));
		const indicator: Mark = { mark: 'new' };

		const selected = step(start, { type: 'indicator-added', key: 'b', indicator });
		const unselected = step(start, { type: 'indicator-added', key: 'c', indicator });
		const unlisted = step(start, { type: 'indicator-added', key: 'e', indicator });

		expect(describeCommands(selected.commands)).toBe('selection +b');
		expect(describeCommands(unselected.commands)).toBe('selection -c');
		expect(describeCommands(unlisted.commands)).toBe('selection -e');
	});
});
