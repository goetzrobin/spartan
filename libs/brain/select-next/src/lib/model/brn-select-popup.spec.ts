import { describe, expect, it } from 'vitest';
import {
	brnSelectAlignsItemWithTrigger,
	brnSelectItemsMounted,
	brnSelectRequiresHiddenValue,
} from './brn-select-derived';
import { brnInitialSelectState } from './brn-select-model';
import {
	after,
	CONTEXT,
	describeCommands,
	type Event,
	listed,
	multiple,
	opened,
	single,
	type State,
	step,
} from './brn-select-table-fixture.test';

const closed = listed(single('banana'));
const openedBy = (method: 'mouse' | 'touch' | 'pen' | 'keyboard' | null): Event => ({
	type: 'popup-opened',
	method,
	pressed: false,
});

describe('select/positioner/SelectPositioner.tsx alignItemWithTriggerActive', () => {
	it.each(['mouse', 'pen', 'keyboard', null] as const)(
		'aligns the selected item for a popup opened by %s',
		(method) => {
			expect(brnSelectAlignsItemWithTrigger(after(closed, [openedBy(method)]))).toBe(true);
		},
	);

	it('never aligns a popup opened by touch', () => {
		expect(brnSelectAlignsItemWithTrigger(after(closed, [openedBy('touch')]))).toBe(false);
	});

	it('never aligns a filterable select', () => {
		expect(brnSelectAlignsItemWithTrigger(after(closed, [openedBy('mouse')], { filterable: true }))).toBe(false);
	});

	it('is off when alignItemWithTrigger is off', () => {
		const state = after(closed, [openedBy('mouse')], { alignItemWithTrigger: false });
		expect(brnSelectAlignsItemWithTrigger(state)).toBe(false);
	});

	it('is false while the popup is not open', () => {
		expect(brnSelectAlignsItemWithTrigger(closed)).toBe(false);
	});
});

describe('select/popup/SelectPopup.tsx', () => {
	const open = opened(single('banana'));

	it('fallbackToAlignPopupToTrigger: stays off until the popup closes and is tried again on the next open', () => {
		const refused = after(open, [{ type: 'alignment-refused' }]);
		expect(brnSelectAlignsItemWithTrigger(refused)).toBe(false);
		const reopened = after(refused, [{ type: 'popup-closed', cause: 'other' }, openedBy('mouse')]);
		expect(brnSelectAlignsItemWithTrigger(reopened)).toBe(true);
	});

	it('handleResize: an aligned popup closes with the window-resize reason', () => {
		expect(describeCommands(step(open, { type: 'window-resized' }).commands)).toBe('close window-resize');
	});

	it('handleResize: a popup that is not aligned stays open', () => {
		const refused = after(open, [{ type: 'alignment-refused' }]);
		expect(step(refused, { type: 'window-resized' }).commands).toEqual([]);
	});

	it('highlights the first item once aligned when nothing is selected or highlighted', () => {
		const result = step(opened(single(null)), { type: 'popup-aligned', highlighted: false });
		expect(describeCommands(result.commands)).toBe('highlight a none');
	});

	it.each([
		['an item is selected', opened(single('banana')), {}, false],
		['an item is highlighted', opened(single(null)), {}, true],
		['highlightItemOnHover is off', opened(single(null)), { highlightItemOnHover: false }, false],
		['there are no items', after(brnInitialSelectState<string, string>(single(null)), [openedBy('mouse')]), {}, false],
	] as const)('highlights nothing once aligned when %s', (_name, state: State, context, highlighted) => {
		expect(step(state, { type: 'popup-aligned', highlighted }, context).commands).toEqual([]);
	});
});

describe('select/trigger/SelectTrigger.tsx onFocus', () => {
	it('closes an aligned popup that would cover the focused trigger, with the none reason', () => {
		expect(describeCommands(step(opened(single('banana')), { type: 'trigger-focused' }).commands)).toBe('close none');
	});

	it('leaves a popup that is not aligned open', () => {
		const state = after(closed, [openedBy('touch')]);
		expect(step(state, { type: 'trigger-focused' }).commands).toEqual([]);
	});

	it('forceMounted: mounts the items before the first open', () => {
		expect(brnSelectItemsMounted(closed)).toBe(false);
		expect(brnSelectItemsMounted(after(closed, [{ type: 'trigger-focused' }]))).toBe(true);
	});

	it('forceMounted: the items stay mounted after the popup has closed', () => {
		const reclosed = after(closed, [
			openedBy('mouse'),
			{ type: 'popup-closed', cause: 'other' },
			{ type: 'popup-hidden' },
		]);
		expect(brnSelectItemsMounted(reclosed)).toBe(true);
	});
});

describe('select/root/SelectRoot.tsx handleOpenChange', () => {
	it.each(['focus-out', 'outside-press'] as const)('marks the field touched when the popup closes by %s', (cause) => {
		const result = step(opened(single('banana')), { type: 'popup-closed', cause });
		expect(describeCommands(result.commands)).toBe('cancel selection-guard, touched');
	});

	it('does not mark the field touched for any other close', () => {
		const result = step(opened(single('banana')), { type: 'popup-closed', cause: 'other' });
		expect(describeCommands(result.commands)).toBe('cancel selection-guard');
	});
});

describe('select/root/SelectRoot.tsx hidden input', () => {
	it('onFocus: moves focus to the trigger', () => {
		expect(describeCommands(step(closed, { type: 'hidden-input-focused' }).commands)).toBe('focus trigger');
	});

	it('required: a multiple select with a value no longer requires the nameless shared input', () => {
		expect(brnSelectRequiresHiddenValue(listed(multiple('apple')), true, CONTEXT)).toBe(false);
		expect(brnSelectRequiresHiddenValue(listed(multiple()), true, CONTEXT)).toBe(true);
		expect(brnSelectRequiresHiddenValue(listed(single('apple')), true, CONTEXT)).toBe(true);
		expect(brnSelectRequiresHiddenValue(listed(single(null)), false, CONTEXT)).toBe(false);
	});
});

describe('select model lifecycle', () => {
	it('ignores every event once destroyed', () => {
		const destroyed = after(opened(single('banana')), [{ type: 'destroyed' }]);
		expect(step(destroyed, openedBy('mouse'))).toEqual({
			state: { kind: 'destroyed' },
			commands: [],
			result: { handled: false },
		});
	});

	it('cancels the running timers when destroyed while auto-scrolling', () => {
		const scrolling = after(opened(single('banana')), [{ type: 'arrow-hovered', direction: 'down', moved: true }]);
		expect(describeCommands(step(scrolling, { type: 'destroyed' }).commands)).toBe(
			'cancel selection-guard, cancel scroll-tick',
		);
	});
});
