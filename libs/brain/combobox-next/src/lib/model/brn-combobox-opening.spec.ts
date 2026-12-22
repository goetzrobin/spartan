import { describe, expect, it } from 'vitest';
import { brnComboboxHighlighted } from './brn-combobox-derived';
import { brnInitialComboboxState } from './brn-combobox-steps';
import {
	added,
	after,
	BESIDE,
	CONTEXT,
	describeState,
	ENTRIES,
	entry,
	IN_POPUP,
	listed,
	single,
	step,
	type State,
} from './brn-combobox-table-fixture.test';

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
			{ type: 'popup-opened', modality: 'keyboard', inputValue: { kind: 'own' } },
		]);
		expect(brnComboboxHighlighted(state)).toBe('a');
	});

	it('forgets the arrow key opening once the popover refused that open and something else happened', () => {
		const state = after(listed(single(null)), [
			arrowDown,
			{ type: 'input-pressed', cause: 'click' },
			{ type: 'popup-opened', modality: 'pointer', inputValue: { kind: 'own' } },
		]);
		expect(brnComboboxHighlighted(state)).toBeNull();
	});

	it('keeps the arrow key opening through the items that mount before the popup announces its open', () => {
		const state = after(brnInitialComboboxState<string, string, string>(single(null), null, CONTEXT), [
			arrowDown,
			...ENTRIES.map((item) => added(item)),
			{ type: 'popup-opened', modality: 'keyboard', inputValue: { kind: 'own' } },
		]);
		expect(brnComboboxHighlighted(state)).toBe('a');
	});

	it('does not carry a refused arrow key opening into a later open after a settled proposal', () => {
		const state = after(listed(single(null)), [
			arrowDown,
			{ type: 'value-settled', taken: false },
			{ type: 'popup-opened', modality: 'pointer', inputValue: { kind: 'own' } },
		]);
		expect(brnComboboxHighlighted(state)).toBeNull();
	});
});

describe('combobox opening with an input value the parent owns', () => {
	it('keeps the highlight an arrow key asked for', () => {
		const opening = { type: 'popup-opened', modality: 'keyboard', inputValue: { kind: 'given', value: '' } } as const;
		const state = after(listed(single(null)), [arrowDown, opening], { inputValueGiven: true });
		expect(brnComboboxHighlighted(state)).toBe('a');
	});
});

describe('combobox items that register after the popup opened', () => {
	const late = ENTRIES.map((item) => added(item));

	it('highlights the first item an arrow key asked for once the items register', () => {
		const state = after(brnInitialComboboxState<string, string, string>(single(null), null, CONTEXT), [
			arrowDown,
			{ type: 'popup-opened', modality: 'keyboard', inputValue: { kind: 'own' } },
			...late,
		]);
		expect(brnComboboxHighlighted(state)).toBe('a');
	});

	it('highlights the selected item once the items register', () => {
		const state = after(brnInitialComboboxState<string, string, string>(single('Cherry'), null, CONTEXT), [
			{ type: 'popup-opened', modality: 'pointer', inputValue: { kind: 'own' } },
			...late,
		]);
		expect(brnComboboxHighlighted(state)).toBe('c');
	});

	it('leaves a pointer opening without a selection unhighlighted once the items register', () => {
		const state = after(brnInitialComboboxState<string, string, string>(single(null), null, CONTEXT), [
			{ type: 'popup-opened', modality: 'pointer', inputValue: { kind: 'own' } },
			...late,
		]);
		expect(brnComboboxHighlighted(state)).toBeNull();
	});

	it('does not move a highlight the user placed after the first items registered', () => {
		const state = after(brnInitialComboboxState<string, string, string>(single('Cherry'), null, CONTEXT), [
			{ type: 'popup-opened', modality: 'pointer', inputValue: { kind: 'own' } },
			added(ENTRIES[0] ?? entry('a', 'Apple')),
			{ type: 'item-hovered', key: 'a', pointerType: 'mouse', moved: true },
			...late.slice(1),
		]);
		expect(brnComboboxHighlighted(state)).toBe('a');
	});
});

describe('combobox reopening before the popup has hidden', () => {
	const clear = { type: 'propose-input-value', value: '', reason: 'input-clear', typed: false, cause: null } as const;
	const reopen = { type: 'popup-opened', modality: 'pointer', inputValue: { kind: 'own' } } as const;

	function closing(value: string | null, text: string, placement = IN_POPUP): State {
		return after(listed(single(value)), [
			placement,
			reopen,
			{ type: 'input-edited', value: text, typed: true, composing: false, cause: 'input' },
			{ type: 'popup-closed' },
		]);
	}

	it('clears the query the interrupted close left in a popup input', () => {
		expect(step(closing(null, 'an'), reopen).commands).toContainEqual(clear);
	});

	it('clears a selected label the parent wrote while the popup was closing', () => {
		const state = after(closing('Banana', 'an'), [{ type: 'input-value-input-changed', value: 'Banana' }]);
		expect(step(state, reopen).commands).toContainEqual(clear);
	});

	it('keeps a value the parent wrote for the reopen', () => {
		const state = after(closing(null, 'an'), [{ type: 'input-value-input-changed', value: 'Cherry' }]);
		expect(step(state, reopen).commands).not.toContainEqual(clear);
	});

	it('keeps text typed after the popup started to close, even when it spells the selected label', () => {
		const typed = { type: 'input-edited', value: 'Banana', typed: true, composing: false, cause: 'input' } as const;
		expect(step(after(closing('Banana', 'Banan'), [typed]), reopen).commands).not.toContainEqual(clear);
	});

	it('keeps the text a composition started after the popup began to close', () => {
		const composed = { type: 'input-edited', value: 'an', typed: true, composing: true, cause: 'input' } as const;
		expect(step(after(closing(null, 'an'), [composed]), reopen).commands).not.toContainEqual(clear);
	});

	it('keeps the text of an input beside the trigger', () => {
		expect(step(closing(null, 'an', BESIDE), reopen).commands).not.toContainEqual(clear);
	});

	it('clears the text left by the close even when it spells the selected label in another case', () => {
		const given = { inputValueGiven: true, inputValueSeeded: true };
		const typed = { type: 'input-edited', value: 'banana', typed: true, composing: false, cause: 'input' } as const;
		const echoed = { type: 'input-value-input-changed', value: 'banana' } as const;
		const state = after(listed(single('Banana')), [IN_POPUP, reopen, typed, echoed, { type: 'popup-closed' }], given);
		const again = { ...reopen, inputValue: { kind: 'given', value: 'banana' } } as const;
		expect(step(state, again, given).commands).toContainEqual(clear);
	});

	it('keeps text nobody changed while the popup was open', () => {
		const given = { type: 'input-value-input-changed', value: 'an' } as const;
		const state = after(listed(single(null)), [IN_POPUP, given, reopen, { type: 'popup-closed' }]);
		expect(step(state, reopen).commands).not.toContainEqual(clear);
		expect(describeState(step(state, reopen).state)).toContain('open "an"');
	});

	it('clears text the parent wrote with the first open once that popup closes', () => {
		const first = { ...reopen, inputValue: { kind: 'given', value: 'an' } } as const;
		const state = after(listed(single(null)), [IN_POPUP, first, { type: 'popup-closed' }]);
		expect(step(state, reopen).commands).toContainEqual(clear);
	});

	it('keeps a value the parent wrote together with the reopen', () => {
		const result = step(closing(null, 'an'), { ...reopen, inputValue: { kind: 'given', value: 'Cherry' } });
		expect(result.commands).not.toContainEqual(clear);
		expect(describeState(result.state)).toContain('open "Cherry"');
	});

	it('only asks for the clear when the parent owns the input value', () => {
		const state = step(closing(null, 'an'), reopen, { inputValueGiven: true }).state;
		expect(describeState(state)).toContain('open "an"');
	});
});
