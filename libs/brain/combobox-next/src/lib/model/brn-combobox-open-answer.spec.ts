import { describe, expect, it } from 'vitest';
import { brnComboboxHighlighted } from './brn-combobox-derived';
import {
	after,
	describeState,
	given,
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

describe('combobox typing that asks a closing popup to open', () => {
	const clear = { type: 'propose-input-value', value: '', reason: 'input-clear', typed: false, cause: null } as const;
	const granted = { type: 'open-granted' } as const;
	const refused = { type: 'open-refused' } as const;
	const reopen = { type: 'popup-opened', modality: 'pointer', by: 'program' } as const;

	function closing(value: string | null, text: string, placement = IN_POPUP): State {
		return after(listed(single(value)), [
			placement,
			reopen,
			{ type: 'input-edited', value: text, typed: true, composing: false, cause: 'input' },
			{ type: 'popup-closed' },
		]);
	}

	it('gives up the waiting arrow key highlight on the next key when the parent refused to clear its text', () => {
		const asked = step(after(closing(null, 'an'), [arrowDown], given('an')), reopen, given('an'));
		const typed = { type: 'input-edited', value: 'ana', typed: true, composing: false, cause: 'input' } as const;
		const echoed = { type: 'input-value-input-changed', value: 'ana' } as const;
		const emptied = { type: 'input-value-input-changed', value: '' } as const;
		const state = after(asked.state, [typed, echoed, emptied], given(''));
		expect(brnComboboxHighlighted(state)).toBeNull();
	});

	it('releases the left text once typing asked for the open, whoever opens the popup later', () => {
		const typed = { type: 'input-edited', value: 'ana', typed: true, composing: false, cause: 'input' } as const;
		const filledIn = { type: 'input-edited', value: 'an', typed: false, composing: false, cause: 'input' } as const;
		const approached = { type: 'trigger-approached', by: 'mousedown' } as const;
		const pressed = { type: 'input-pressed', cause: 'click' } as const;
		for (const later of [[], [approached], [arrowDown], [pressed], [filledIn]] as const) {
			const state = after(closing(null, 'an'), [typed, granted, ...later], given('an'));
			expect(step(state, reopen, given('an')).commands).not.toContainEqual(clear);
		}
	});

	it('filters the closing list by the live text once typing has released the left text', () => {
		const typed = { type: 'input-edited', value: 'ch', typed: true, composing: false, cause: 'input' } as const;
		expect(describeState(after(closing(null, 'an'), [typed, granted]))).toContain('[c]');
	});

	it('takes the left text and its query back when the open that typing asked for was refused', () => {
		const typed = { type: 'input-edited', value: 'ch', typed: true, composing: false, cause: 'input' } as const;
		const state = after(closing(null, 'an'), [typed, refused], given('an'));
		expect(describeState(state)).toContain('[b]');
		expect(step(state, reopen, given('an')).commands).toContainEqual(clear);
	});

	it('filters by a released text that spells the selected label', () => {
		const typed = { type: 'input-edited', value: 'Banana', typed: true, composing: false, cause: 'input' } as const;
		const echoed = { type: 'input-value-input-changed', value: 'Banana' } as const;
		expect(describeState(after(closing('Banana', 'Banan'), [typed, granted, echoed], given('Banana')))).toContain(
			'[b]',
		);
	});

	it('keeps the released text when a later open is refused, because an earlier one was granted', () => {
		const typed = { type: 'input-edited', value: 'ch', typed: true, composing: false, cause: 'input' } as const;
		const more = { type: 'input-edited', value: 'che', typed: true, composing: false, cause: 'input' } as const;
		const pressed = { type: 'input-pressed', cause: 'click' } as const;
		expect(describeState(after(closing(null, 'an'), [typed, granted, pressed, refused]))).toContain('[c]');
		expect(describeState(after(closing(null, 'an'), [typed, granted, more, refused]))).toContain('[c]');
		const kept = after(closing(null, 'an'), [typed, granted, pressed, refused], given('an'));
		expect(step(kept, reopen, given('an')).commands).not.toContainEqual(clear);
	});

	it('follows text typed after an untouched close, also when its open is refused', () => {
		const typed = { type: 'input-edited', value: 'ch', typed: true, composing: false, cause: 'input' } as const;
		const untouched = after(listed(single(null)), [IN_POPUP, reopen, { type: 'popup-closed' }]);
		const state = after(untouched, [typed, refused]);
		expect(describeState(state)).toContain('[c]');
		const again = after(state, [reopen, { type: 'popup-closed' }]);
		expect(step(again, reopen).commands).toContainEqual(clear);
	});

	it('keeps the highlight of the closing list until the open is granted', () => {
		const hovered = { type: 'item-hovered', key: 'b', pointerType: 'mouse', moved: true } as const;
		const query = { type: 'input-edited', value: 'an', typed: true, composing: false, cause: 'input' } as const;
		const typed = { type: 'input-edited', value: 'ch', typed: true, composing: false, cause: 'input' } as const;
		const closed = after(listed(single(null)), [IN_POPUP, reopen, query, hovered, { type: 'popup-closed' }]);
		const asked = step(closed, typed);
		expect(asked.commands.map((command) => command.type)).not.toContain('report-highlight');
		expect(describeState(step(asked.state, refused).state)).toContain('[b*@0/none]');
	});

	it('forgets an arrow key whose open was refused', () => {
		const state = after(listed(single(null)), [arrowDown, refused, reopen]);
		expect(brnComboboxHighlighted(state)).toBeNull();
	});
});
