import { describe, expect, it } from 'vitest';
import { brnAutocompleteFocusOf } from './brn-autocomplete-focus';
import { BRN_AUTOCOMPLETE_OPENING_SETTLED, type BrnAutocompleteOpen } from './brn-autocomplete-model';
import { nextBrnAutocompleteState } from './brn-autocomplete-steps';
import { type ColumnName, columns } from './brn-autocomplete-table-columns.test';
import { CONTEXT, type Row, type State, starts } from './brn-autocomplete-table-fixture.test';

const KEPT_BY_INLINE: readonly string[] = [
	'inline-changed',
	'input-focused',
	'input-blurred',
	'input-registered',
	'input-removed',
	'disabled-changed',
	'popup-opened',
	'popup-closed',
	'popup-hidden',
	'destroyed',
];

function openViewOf(state: State): BrnAutocompleteOpen<string, string, string> | null {
	if (state.kind !== 'inline') return null;
	return {
		kind: 'open',
		entries: state.entries,
		value: state.value,
		completion: state.completion,
		typing: state.typing,
		submit: state.submit,
		inputPlacement: 'beside-trigger',
		focus: brnAutocompleteFocusOf(state.focus),
		highlight: state.highlight,
		modality: state.modality,
		pick: state.pick,
		reindex: state.reindex,
		opening: BRN_AUTOCOMPLETE_OPENING_SETTLED,
	};
}

describe('autocomplete inline delegation', () => {
	it('never leaves the open state for an event an inline list hands to the open path', () => {
		const inlineRows = (Object.keys(starts) as Row[]).filter((row) => row.startsWith('inline'));
		const left: string[] = [];
		for (const row of inlineRows) {
			const view = openViewOf(starts[row]);
			expect(view).not.toBeNull();
			if (view === null) continue;
			for (const name of Object.keys(columns) as ColumnName[]) {
				const { event, context } = columns[name];
				if (KEPT_BY_INLINE.includes(event.type)) continue;
				const step = nextBrnAutocompleteState(view, event, { ...CONTEXT, ...context });
				if (step.state.kind !== 'open') left.push(`${row} > ${name}: ${step.state.kind}`);
			}
		}
		expect(inlineRows.length).toBeGreaterThan(9);
		expect(left).toEqual([]);
	});
});
