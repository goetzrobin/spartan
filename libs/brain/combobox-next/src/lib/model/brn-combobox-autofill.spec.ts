import { describe, expect, it } from 'vitest';
import { brnComboboxHighlighted } from './brn-combobox-derived';
import { after, describeState, opened, single, step } from './brn-combobox-table-fixture.test';

describe('combobox autofill', () => {
	it('proposes an autofilled text as not typed', () => {
		const result = step(opened(single(null)), {
			type: 'input-edited',
			value: 'Cherry',
			typed: false,
			composing: false,
			cause: 'input',
		});
		expect(result.commands).toContainEqual({
			type: 'propose-input-value',
			value: 'Cherry',
			reason: 'input-change',
			typed: false,
			cause: 'input',
		});
	});

	it('does not count an accepted autofill as a typed query', () => {
		const state = after(opened(single(null)), [
			{ type: 'input-value-changed', value: 'Cherry', reason: 'input-change', typed: false },
		]);
		expect(describeState(state)).not.toContain('query-changed');
	});

	it('keeps the highlight through an accepted autofill instead of resetting it like typing', () => {
		const state = after(
			opened(single(null)),
			[
				{ type: 'item-hovered', key: 'c', pointerType: 'mouse', moved: true },
				{ type: 'input-value-changed', value: 'e', reason: 'input-change', typed: false },
			],
			{ autoHighlight: 'when-filtered' },
		);
		expect(brnComboboxHighlighted(state)).toBe('c');
	});
});
