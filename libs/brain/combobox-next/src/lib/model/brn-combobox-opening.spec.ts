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
	given,
	IN_POPUP,
	listed,
	single,
	step,
	type Context,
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
		const state = after(listed(single(null)), [arrowDown, { type: 'popup-opened', modality: 'keyboard' }]);
		expect(brnComboboxHighlighted(state)).toBe('a');
	});

	it('forgets the arrow key opening once the popover refused that open and something else happened', () => {
		const state = after(listed(single(null)), [
			arrowDown,
			{ type: 'input-pressed', cause: 'click' },
			{ type: 'popup-opened', modality: 'pointer' },
		]);
		expect(brnComboboxHighlighted(state)).toBeNull();
	});

	it('keeps the arrow key opening through the items that mount before the popup announces its open', () => {
		const state = after(brnInitialComboboxState<string, string, string>(single(null), null, CONTEXT), [
			arrowDown,
			...ENTRIES.map((item) => added(item)),
			{ type: 'popup-opened', modality: 'keyboard' },
		]);
		expect(brnComboboxHighlighted(state)).toBe('a');
	});

	it('does not carry a refused arrow key opening into a later open after a settled proposal', () => {
		const state = after(listed(single(null)), [
			arrowDown,
			{ type: 'value-settled', taken: false },
			{ type: 'popup-opened', modality: 'pointer' },
		]);
		expect(brnComboboxHighlighted(state)).toBeNull();
	});
});

describe('combobox opening with an input value the parent owns', () => {
	it('keeps the highlight an arrow key asked for', () => {
		const opening = { type: 'popup-opened', modality: 'keyboard' } as const;
		const state = after(listed(single(null)), [arrowDown, opening], given(''));
		expect(brnComboboxHighlighted(state)).toBe('a');
	});
});

describe('combobox items that register after the popup opened', () => {
	const late = ENTRIES.map((item) => added(item));

	it('highlights the first item an arrow key asked for once the items register', () => {
		const state = after(brnInitialComboboxState<string, string, string>(single(null), null, CONTEXT), [
			arrowDown,
			{ type: 'popup-opened', modality: 'keyboard' },
			...late,
		]);
		expect(brnComboboxHighlighted(state)).toBe('a');
	});

	it('highlights the selected item once the items register', () => {
		const state = after(brnInitialComboboxState<string, string, string>(single('Cherry'), null, CONTEXT), [
			{ type: 'popup-opened', modality: 'pointer' },
			...late,
		]);
		expect(brnComboboxHighlighted(state)).toBe('c');
	});

	it('leaves a pointer opening without a selection unhighlighted once the items register', () => {
		const state = after(brnInitialComboboxState<string, string, string>(single(null), null, CONTEXT), [
			{ type: 'popup-opened', modality: 'pointer' },
			...late,
		]);
		expect(brnComboboxHighlighted(state)).toBeNull();
	});

	it('does not move a highlight the user placed after the first items registered', () => {
		const state = after(brnInitialComboboxState<string, string, string>(single('Cherry'), null, CONTEXT), [
			{ type: 'popup-opened', modality: 'pointer' },
			added(ENTRIES[0] ?? entry('a', 'Apple')),
			{ type: 'item-hovered', key: 'a', pointerType: 'mouse', moved: true },
			...late.slice(1),
		]);
		expect(brnComboboxHighlighted(state)).toBe('a');
	});
});

describe('combobox reopening before the popup has hidden', () => {
	const clear = { type: 'propose-input-value', value: '', reason: 'input-clear', typed: false, cause: null } as const;
	const reopen = { type: 'popup-opened', modality: 'pointer' } as const;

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
		const parent = given('banana');
		const typed = { type: 'input-edited', value: 'banana', typed: true, composing: false, cause: 'input' } as const;
		const echoed = { type: 'input-value-input-changed', value: 'banana' } as const;
		const state = after(listed(single('Banana')), [IN_POPUP, reopen, typed, echoed, { type: 'popup-closed' }], parent);
		expect(step(state, reopen, parent).commands).toContainEqual(clear);
	});

	it('keeps text nobody changed while the popup was open', () => {
		const seeded = { type: 'input-value-input-changed', value: 'an' } as const;
		const state = after(listed(single(null)), [IN_POPUP, seeded, reopen, { type: 'popup-closed' }]);
		expect(step(state, reopen).commands).not.toContainEqual(clear);
		expect(describeState(step(state, reopen).state)).toContain('open "an"');
	});

	it('clears text the parent wrote with the first open once that popup closes', () => {
		const state = after(listed(single(null)), [IN_POPUP, reopen, { type: 'popup-closed' }], given('an'));
		expect(step(state, reopen, given('an')).commands).toContainEqual(clear);
	});

	it('keeps a value the parent wrote together with the reopen', () => {
		const result = step(closing(null, 'an'), reopen, given('Cherry'));
		expect(result.commands).not.toContainEqual(clear);
		expect(describeState(result.state)).toContain('open "Cherry"');
	});

	it('only asks for the clear when the parent owns the input value', () => {
		const state = step(closing(null, 'an'), reopen, given('an')).state;
		expect(describeState(state)).toContain('open "an"');
	});

	it('clears untyped text, as from autofill, that arrived while the popup was open', () => {
		const filledIn = { type: 'input-edited', value: 'an', typed: false, composing: false, cause: 'input' } as const;
		const state = after(listed(single(null)), [IN_POPUP, reopen, filledIn, { type: 'popup-closed' }]);
		expect(step(state, reopen).commands).toContainEqual(clear);
	});

	it('clears a selected label the parent wrote while the popup was open', () => {
		const wrote = { type: 'input-value-input-changed', value: 'Banana' } as const;
		const open = after(listed(single('Banana')), [IN_POPUP, reopen], given(''));
		expect(describeState(open)).toContain('open ""');
		const state = after(open, [wrote, { type: 'popup-closed' }], given('Banana'));
		expect(step(state, reopen, given('Banana')).commands).toContainEqual(clear);
	});

	it('keeps retyped text after a refused open, where Base UI compares it with the left text and clears it', () => {
		const typed = { type: 'input-edited', value: 'an', typed: true, composing: false, cause: 'input' } as const;
		expect(step(after(closing(null, 'an'), [typed]), reopen).commands).not.toContainEqual(clear);
	});

	it('highlights the first item of the whole list when an arrow key reopens it and the text is cleared', () => {
		const { state, commands } = step(after(closing(null, 'an'), [arrowDown]), reopen);
		expect(brnComboboxHighlighted(state)).toBe('a');
		expect(commands.filter((command) => command.type === 'report-highlight')).toEqual([
			{ type: 'report-highlight', key: 'a', index: 0, reason: 'keyboard' },
		]);
	});

	it('keeps the arrow key highlight waiting until the parent has cleared its text', () => {
		const asked = step(after(closing(null, 'an'), [arrowDown], given('an')), reopen, given('an'));
		expect(brnComboboxHighlighted(asked.state)).toBeNull();
		const answered = step(asked.state, { type: 'input-value-input-changed', value: '' }, given(''));
		expect(brnComboboxHighlighted(answered.state)).toBe('a');
	});

	it('gives up the waiting arrow key highlight on the next key when the parent refused to clear its text', () => {
		const asked = step(after(closing(null, 'an'), [arrowDown], given('an')), reopen, given('an'));
		const typed = { type: 'input-edited', value: 'ana', typed: true, composing: false, cause: 'input' } as const;
		const echoed = { type: 'input-value-input-changed', value: 'ana' } as const;
		const emptied = { type: 'input-value-input-changed', value: '' } as const;
		const state = after(asked.state, [typed, echoed, emptied], given(''));
		expect(brnComboboxHighlighted(state)).toBeNull();
	});

	it('applies the waiting arrow key highlight to the text the parent answers with', () => {
		const asked = step(after(closing(null, 'an'), [arrowDown], given('an')), reopen, given('an'));
		const answered = step(asked.state, { type: 'input-value-input-changed', value: 'ch' }, given('ch'));
		expect(brnComboboxHighlighted(answered.state)).toBe('c');
	});

	it('asks the parent only once to clear a text nobody changes', () => {
		const asked = step(closing(null, 'an'), reopen, given('an'));
		expect(asked.commands).toContainEqual(clear);
		const again = step(after(asked.state, [{ type: 'popup-closed' }], given('an')), reopen, given('an'));
		expect(again.commands).not.toContainEqual(clear);
	});

	it('keeps an initial text that arrives after the popup opened', () => {
		const seeded = { type: 'input-value-seeded', value: 'an' } as const;
		for (const context of [{}, given('an')]) {
			const state = after(listed(single(null)), [IN_POPUP, reopen, seeded, { type: 'popup-closed' }], context);
			expect(step(state, reopen, context).commands).not.toContainEqual(clear);
		}
	});

	it('applies either arrow key once the parent has cleared its text, with an automatic highlight too', () => {
		for (const autoHighlight of ['when-filtered', 'always'] as const) {
			for (const [key, expected] of [
				['ArrowDown', 'a'],
				['ArrowUp', 'c'],
			] as const) {
				const arrow = { ...arrowDown, press: { ...arrowDown.press, key } };
				const asked = step(after(closing(null, 'an'), [arrow], given('an')), reopen, { ...given('an'), autoHighlight });
				expect(brnComboboxHighlighted(asked.state)).toBe('b');
				const emptied = { type: 'input-value-input-changed', value: '' } as const;
				const answered = step(asked.state, emptied, { ...given(''), autoHighlight });
				expect(brnComboboxHighlighted(answered.state)).toBe(expected);
			}
		}
	});

	it('keeps waiting for the parent while the pointer rests on an item', () => {
		const asked = step(after(closing(null, 'an'), [arrowDown], given('an')), reopen, given('an'));
		const still = { type: 'item-hovered', key: 'b', pointerType: 'mouse', moved: false } as const;
		const emptied = { type: 'input-value-input-changed', value: '' } as const;
		expect(brnComboboxHighlighted(after(asked.state, [still, emptied], given('')))).toBe('a');
	});

	it('keeps the automatic highlight when the parent refuses to clear its text', () => {
		const context: Partial<Context> = { ...given('an'), autoHighlight: 'always' };
		const asked = step(after(closing(null, 'an'), [arrowDown], context), reopen, context);
		expect(brnComboboxHighlighted(after(asked.state, [{ type: 'matching-changed' }], context))).toBe('b');
	});

	it('never clears text typed while closing, not even when the parent refused or replaced it', () => {
		const typed = { type: 'input-edited', value: 'ana', typed: true, composing: false, cause: 'input' } as const;
		const wrote = { type: 'input-value-input-changed', value: 'Banana' } as const;
		const unanswered = after(closing('Banana', 'an'), [typed], given('an'));
		expect(step(unanswered, reopen, given('an')).commands).not.toContainEqual(clear);
		const replaced = after(unanswered, [wrote], given('Banana'));
		expect(step(replaced, reopen, given('Banana')).commands).not.toContainEqual(clear);
	});
});
