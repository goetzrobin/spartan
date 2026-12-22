import { describe, expect, it } from 'vitest';
import { brnComboboxHighlighted } from './brn-combobox-derived';
import {
	after,
	BESIDE,
	describeState,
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

	it('keeps text typed while closing when typing reopens before the parent has answered', () => {
		const typed = { type: 'input-edited', value: 'ana', typed: true, composing: false, cause: 'input' } as const;
		const state = after(closing(null, 'an'), [typed], given('an'));
		expect(step(state, reopen, given('an')).commands).not.toContainEqual(clear);
	});

	it('releases the left text once typing asked for the open, whoever opens the popup later', () => {
		const typed = { type: 'input-edited', value: 'ana', typed: true, composing: false, cause: 'input' } as const;
		const filledIn = { type: 'input-edited', value: 'an', typed: false, composing: false, cause: 'input' } as const;
		const approached = { type: 'trigger-approached', by: 'mousedown' } as const;
		const pressed = { type: 'input-pressed', cause: 'click' } as const;
		for (const later of [[], [approached], [arrowDown], [pressed], [filledIn]] as const) {
			const state = after(closing(null, 'an'), [typed, ...later], given('an'));
			expect(step(state, reopen, given('an')).commands).not.toContainEqual(clear);
		}
	});

	it('still clears the left text after an edit that asked for no open', () => {
		const emptied = { type: 'input-edited', value: '', typed: true, composing: false, cause: 'input' } as const;
		const filledIn = { type: 'input-edited', value: 'an', typed: false, composing: false, cause: 'input' } as const;
		for (const edit of [emptied, filledIn]) {
			const state = after(closing(null, 'an'), [edit], given('an'));
			expect(step(state, reopen, given('an')).commands).toContainEqual(clear);
		}
	});

	it('freezes and offers the text again at the next close', () => {
		const typed = { type: 'input-edited', value: 'ana', typed: true, composing: false, cause: 'input' } as const;
		const state = after(closing(null, 'an'), [typed, reopen, { type: 'popup-closed' }]);
		expect(step(state, reopen).commands).toContainEqual(clear);
	});

	it('keeps a selected label the parent wrote over the text typed while closing', () => {
		const typed = { type: 'input-edited', value: 'ana', typed: true, composing: false, cause: 'input' } as const;
		const wrote = { type: 'input-value-input-changed', value: 'Banana' } as const;
		const state = after(closing('Banana', 'an'), [typed, wrote], given('Banana'));
		expect(step(state, reopen, given('Banana')).commands).not.toContainEqual(clear);
	});

	it('keeps waiting for the parent while hovering is set to do nothing', () => {
		const context: Partial<Context> = { ...given('an'), highlightItemOnHover: false };
		const asked = step(after(closing(null, 'an'), [arrowDown], context), reopen, context);
		const moved = { type: 'item-hovered', key: 'b', pointerType: 'mouse', moved: true } as const;
		const emptied = { type: 'input-value-input-changed', value: '' } as const;
		expect(brnComboboxHighlighted(after(asked.state, [moved, emptied], { ...context, ...given('') }))).toBe('a');
	});

	it('leaves the highlight with a pointer that took it while the parent had not answered', () => {
		const asked = step(after(closing(null, 'an'), [arrowDown], given('an')), reopen, given('an'));
		const moved = { type: 'item-hovered', key: 'b', pointerType: 'mouse', moved: true } as const;
		const answer = { type: 'input-value-input-changed', value: 'ana' } as const;
		expect(brnComboboxHighlighted(after(asked.state, [moved, answer], given('ana')))).toBe('b');
	});

	it('keeps the typed text when the parent picks the matching item before the popup opens', () => {
		const typed = { type: 'input-edited', value: 'Banana', typed: true, composing: false, cause: 'input' } as const;
		const echoed = { type: 'input-value-input-changed', value: 'Banana' } as const;
		const picked = { type: 'value-changed', value: single('Banana') } as const;
		const left = { type: 'items-left', pointerType: 'mouse', to: 'outside' } as const;
		const focused = { type: 'trigger-approached', by: 'focus' } as const;
		const state = after(closing(null, 'Banan'), [typed, picked, left, focused, echoed], given('Banana'));
		expect(step(state, reopen, given('Banana')).commands).not.toContainEqual(clear);
	});

	it('filters the closing list by the live text once typing has released the left text', () => {
		const typed = { type: 'input-edited', value: 'ch', typed: true, composing: false, cause: 'input' } as const;
		expect(describeState(after(closing(null, 'an'), [typed]))).toContain('[c]');
	});

	it('highlights the first match when an arrow key reopens after typing released the left text', () => {
		const typed = { type: 'input-edited', value: 'ch', typed: true, composing: false, cause: 'input' } as const;
		const { state, commands } = step(after(closing(null, 'an'), [typed, arrowDown]), reopen);
		expect(brnComboboxHighlighted(state)).toBe('c');
		expect(commands).not.toContainEqual(clear);
	});

	it('takes the left text and its query back when the open that typing asked for was refused', () => {
		const typed = { type: 'input-edited', value: 'ch', typed: true, composing: false, cause: 'input' } as const;
		const state = after(closing(null, 'an'), [typed, { type: 'open-refused' }], given('an'));
		expect(describeState(state)).toContain('[b]');
		expect(step(state, reopen, given('an')).commands).toContainEqual(clear);
	});

	it('filters by a released text that spells the selected label', () => {
		const typed = { type: 'input-edited', value: 'Banana', typed: true, composing: false, cause: 'input' } as const;
		const echoed = { type: 'input-value-input-changed', value: 'Banana' } as const;
		expect(describeState(after(closing('Banana', 'Banan'), [typed, echoed], given('Banana')))).toContain('[b]');
	});

	it('keeps every item listed when a composition starts over a mirrored label', () => {
		const composing = { type: 'input-edited', value: 'Bananaa', typed: true, composing: true, cause: 'input' } as const;
		const state = after(listed(single('Banana')), [reopen, { type: 'popup-closed' }, composing]);
		expect(describeState(state)).toContain('[a b*@1/none c d]');
	});
});
