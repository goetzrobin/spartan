import { describe, expect, it } from 'vitest';
import { brnSelectFocusVisibleKey } from './brn-select-highlight';
import { after, type Event, listed, opened, single } from './brn-select-table-fixture.test';

const open = opened(single('banana'));
const down: Event = {
	type: 'key-pressed',
	press: { on: { kind: 'popup' }, key: 'ArrowDown', modifiers: [], composing: false, at: 1000 },
	cause: 'keydown',
};
const hovered = (key: string): Event => ({ type: 'item-hovered', key, pointerType: 'mouse', moved: true });

describe('the option that shows the keyboard focus ring', () => {
	it('is none while the select is closed', () => {
		expect(brnSelectFocusVisibleKey(listed(single('banana')))).toBeNull();
	});

	it('is none for the option that is highlighted when the popup opens', () => {
		expect(open.kind === 'open' && open.highlight.kind).toBe('item');
		expect(brnSelectFocusVisibleKey(open)).toBeNull();
	});

	it('is the option an arrow key highlighted', () => {
		expect(brnSelectFocusVisibleKey(after(open, [down]))).toBe('c');
	});

	it('is none after the pointer highlighted another option', () => {
		expect(brnSelectFocusVisibleKey(after(open, [down, hovered('a')]))).toBeNull();
	});

	it('is back after a key follows the pointer', () => {
		expect(brnSelectFocusVisibleKey(after(open, [hovered('a'), down]))).toBe('b');
	});

	it('is none once the popup closes', () => {
		expect(brnSelectFocusVisibleKey(after(open, [down, { type: 'popup-closed' }]))).toBeNull();
	});
});
