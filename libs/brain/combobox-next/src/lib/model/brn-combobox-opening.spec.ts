import { describe, expect, it } from 'vitest';
import { brnComboboxHighlighted } from './brn-combobox-derived';
import { brnInitialComboboxState } from './brn-combobox-steps';
import { added, after, CONTEXT, ENTRIES, entry, given, listed, single } from './brn-combobox-table-fixture.test';

const arrowDown = {
	type: 'key-pressed',
	press: { key: 'ArrowDown', modifiers: [], composing: false, caret: { kind: 'field', start: 0, end: 0, length: 0 } },
	direction: 'ltr',
	chips: { kind: 'outside' },
	cause: 'key',
} as const;

describe('combobox opening highlight', () => {
	it('highlights the first item when the popup opens right after an arrow key asked for it', () => {
		const state = after(listed(single(null)), [
			arrowDown,
			{ type: 'popup-opened', modality: 'keyboard', by: 'program' },
		]);
		expect(brnComboboxHighlighted(state)).toBe('a');
	});

	it('forgets the arrow key opening once the popover refused that open and something else happened', () => {
		const state = after(listed(single(null)), [
			arrowDown,
			{ type: 'input-pressed', cause: 'click' },
			{ type: 'popup-opened', modality: 'pointer', by: 'program' },
		]);
		expect(brnComboboxHighlighted(state)).toBeNull();
	});

	it('keeps the arrow key opening through the items that mount before the popup announces its open', () => {
		const state = after(brnInitialComboboxState<string, string, string>(single(null), null, CONTEXT), [
			arrowDown,
			...ENTRIES.map((item) => added(item)),
			{ type: 'popup-opened', modality: 'keyboard', by: 'program' },
		]);
		expect(brnComboboxHighlighted(state)).toBe('a');
	});

	it('does not carry a refused arrow key opening into a later open after a settled proposal', () => {
		const state = after(listed(single(null)), [
			arrowDown,
			{ type: 'value-settled', taken: false },
			{ type: 'popup-opened', modality: 'pointer', by: 'program' },
		]);
		expect(brnComboboxHighlighted(state)).toBeNull();
	});
});

describe('combobox opening with an input value the parent owns', () => {
	it('keeps the highlight an arrow key asked for', () => {
		const opening = { type: 'popup-opened', modality: 'keyboard', by: 'program' } as const;
		const state = after(listed(single(null)), [arrowDown, opening], given(''));
		expect(brnComboboxHighlighted(state)).toBe('a');
	});
});

describe('combobox items that register after the popup opened', () => {
	const late = ENTRIES.map((item) => added(item));

	it('highlights the first item an arrow key asked for once the items register', () => {
		const state = after(brnInitialComboboxState<string, string, string>(single(null), null, CONTEXT), [
			arrowDown,
			{ type: 'popup-opened', modality: 'keyboard', by: 'program' },
			...late,
		]);
		expect(brnComboboxHighlighted(state)).toBe('a');
	});

	it('highlights the selected item once the items register', () => {
		const state = after(brnInitialComboboxState<string, string, string>(single('Cherry'), null, CONTEXT), [
			{ type: 'popup-opened', modality: 'pointer', by: 'program' },
			...late,
		]);
		expect(brnComboboxHighlighted(state)).toBe('c');
	});

	it('leaves a pointer opening without a selection unhighlighted once the items register', () => {
		const state = after(brnInitialComboboxState<string, string, string>(single(null), null, CONTEXT), [
			{ type: 'popup-opened', modality: 'pointer', by: 'program' },
			...late,
		]);
		expect(brnComboboxHighlighted(state)).toBeNull();
	});

	it('does not move a highlight the user placed after the first items registered', () => {
		const state = after(brnInitialComboboxState<string, string, string>(single('Cherry'), null, CONTEXT), [
			{ type: 'popup-opened', modality: 'pointer', by: 'program' },
			added(ENTRIES[0] ?? entry('a', 'Apple')),
			{ type: 'item-hovered', key: 'a', pointerType: 'mouse', moved: true },
			...late.slice(1),
		]);
		expect(brnComboboxHighlighted(state)).toBe('a');
	});
});
