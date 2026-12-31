import { describe, expect, it } from 'vitest';
import {
	brnSelectAlignsItemWithTrigger,
	brnSelectClosesOnWindowResize,
	brnSelectItemsMounted,
	brnSelectKeepsItemsMounted,
	brnSelectOpenAnchor,
	brnSelectOwnsPlacement,
	brnSelectRequiresHiddenValue,
	brnSelectSelectedIndex,
	brnSelectTriggerFocus,
} from './brn-select-derived';
import { brnInitialSelectState } from './brn-select-model';
import {
	after,
	changed,
	CONTEXT,
	type Context,
	describeCommands,
	describeResult,
	entry,
	type Event,
	listed,
	type Mark,
	MEASURE,
	multiple,
	opened,
	type Part,
	px,
	removed,
	settled,
	single,
	SIZED,
	type State,
	step,
} from './brn-select-table-fixture.test';

const closed = listed(single('banana'));
const open = opened(single('banana'));
const opening: Event = { type: 'popup-opened' };
const hovered = (key: string): Event => ({ type: 'item-hovered', key, pointerType: 'mouse', moved: true });
const sized: Event = SIZED;
const measuring = (state: State, measure = MEASURE): State =>
	after(state, [{ type: 'popup-positioned' }, { type: 'alignment-measured', measure }]);
const refusedOpen = after(measuring(open, { ...MEASURE, pinchZoomed: true }), [sized]);
const PLACED = 'place popup bottom scroll 0 origin 7.5';
const MEASURED = 'measure popup';
const openedWith = (context: Partial<Context>): State => opened(single('banana'), context);

describe('select/positioner/SelectPositioner.tsx alignItemWithTriggerActive', () => {
	it.each(['mouse', 'pen', 'keyboard', null] as const)('aligns the selected item for a popup opened by %s', (input) => {
		expect(brnSelectAlignsItemWithTrigger(openedWith({ openInput: input }))).toBe(true);
	});

	it('never aligns a popup opened by touch', () => {
		expect(brnSelectAlignsItemWithTrigger(openedWith({ openInput: 'touch' }))).toBe(false);
	});

	it('never aligns a filterable select', () => {
		expect(brnSelectAlignsItemWithTrigger(openedWith({ filterable: true }))).toBe(false);
	});

	it('is off when alignItemWithTrigger is off', () => {
		expect(brnSelectAlignsItemWithTrigger(openedWith({ alignItemWithTrigger: false }))).toBe(false);
	});

	it('is false while the popup is not open', () => {
		expect(brnSelectAlignsItemWithTrigger(closed)).toBe(false);
		expect(brnSelectAlignsItemWithTrigger(after(open, [{ type: 'popup-closed' }]))).toBe(false);
	});

	it('keeps what the open decided when alignItemWithTrigger changes while the popup is mounted', () => {
		const off: Partial<Context> = { alignItemWithTrigger: false };
		expect(brnSelectAlignsItemWithTrigger(open)).toBe(true);
		expect(brnSelectOwnsPlacement(open)).toBe(true);
		const positioned = step(open, { type: 'popup-positioned' }, off);
		expect(describeCommands(positioned.commands)).toBe('reset popup origin, measure alignment text=none value=none');
		const closing = after(open, [{ type: 'popup-closed' }], off);
		expect(brnSelectOwnsPlacement(closing)).toBe(true);
		const unaligned = openedWith(off);
		expect(brnSelectOwnsPlacement(unaligned)).toBe(false);
		expect(step(unaligned, { type: 'popup-positioned' }).commands).toEqual([]);
	});

	it('owns no placement while closed or destroyed, whatever the next open would do', () => {
		expect(brnSelectOwnsPlacement(closed)).toBe(false);
		expect(brnSelectOwnsPlacement(after(open, [{ type: 'popup-closed' }, { type: 'popup-hidden' }]))).toBe(false);
		expect(brnSelectOwnsPlacement(after(open, [{ type: 'destroyed' }]))).toBe(false);
	});

	it('reads alignItemWithTrigger again once the popup has unmounted', () => {
		const off: Partial<Context> = { alignItemWithTrigger: false };
		const hidden = after(open, [{ type: 'popup-closed' }, { type: 'popup-hidden' }], off);
		expect(brnSelectOwnsPlacement(hidden)).toBe(false);
		expect(brnSelectAlignsItemWithTrigger(after(hidden, [opening], off))).toBe(false);
		const back = after(openedWith(off), [{ type: 'popup-closed' }, { type: 'popup-hidden' }]);
		expect(brnSelectOwnsPlacement(back)).toBe(false);
		expect(brnSelectAlignsItemWithTrigger(after(back, [opening]))).toBe(true);
	});
});

describe('select/popup/SelectPopup.tsx', () => {
	it('fallbackToAlignPopupToTrigger: stays off until the popup closes and is tried again on the next open', () => {
		expect(brnSelectAlignsItemWithTrigger(refusedOpen)).toBe(false);
		const reopened = after(refusedOpen, [{ type: 'popup-closed' }, opening]);
		expect(brnSelectAlignsItemWithTrigger(reopened)).toBe(true);
	});

	it('handleResize: the engine is asked to close on a window resize only while the item is aligned', () => {
		expect(brnSelectClosesOnWindowResize(open)).toBe(true);
		expect(brnSelectClosesOnWindowResize(refusedOpen)).toBe(false);
		expect(brnSelectClosesOnWindowResize(openedWith({ openInput: 'touch' }))).toBe(false);
		expect(brnSelectClosesOnWindowResize(closed)).toBe(false);
	});

	it('handleResize: asks to close on a window resize only while the item is aligned', () => {
		const resized: Event = { type: 'window-resized' };
		expect(describeResult(step(open, resized).result)).toBe('closes');
		expect(step(open, resized).commands).toEqual([]);
		expect(describeResult(step(refusedOpen, resized).result)).toBe('ignored');
		expect(describeResult(step(openedWith({ alignItemWithTrigger: false }), resized).result)).toBe('ignored');
		expect(describeResult(step(openedWith({ openInput: 'touch' }), resized).result)).toBe('ignored');
		expect(describeResult(step(after(open, [{ type: 'popup-closed' }]), resized).result)).toBe('ignored');
		expect(describeResult(step(closed, resized).result)).toBe('ignored');
	});

	it('highlights the first item once aligned when nothing is selected or highlighted', () => {
		const result = step(measuring(opened(single(null))), sized);
		expect(describeCommands(result.commands)).toBe(`${PLACED}, lit a@0 none, focus a, ${MEASURED}`);
	});

	it.each([
		['an item is selected', opened(single('banana')), {}],
		['an item is highlighted', after(opened(single(null)), [hovered('c')]), {}],
		['highlightItemOnHover is off', opened(single(null)), { highlightItemOnHover: false }],
		[
			'there are no items',
			after(brnInitialSelectState<string, string, string, Mark, Part>(single(null)), [opening]),
			{},
		],
	] as const)('highlights nothing once aligned when %s', (_name, state: State, context) => {
		expect(describeCommands(step(measuring(state), sized, context).commands)).toBe(`${PLACED}, ${MEASURED}`);
	});
});

describe('select/trigger/SelectTrigger.tsx onFocus', () => {
	it('holds the placement, which lets the popover close on trigger focus, only while the popup would cover the trigger', () => {
		expect(brnSelectAlignsItemWithTrigger(open)).toBe(true);
		expect(brnSelectAlignsItemWithTrigger(openedWith({ openInput: 'touch' }))).toBe(false);
		expect(brnSelectAlignsItemWithTrigger(closed)).toBe(false);
	});

	it('tells the popover that a trigger focus closes only while the popup covers the trigger', () => {
		expect(brnSelectTriggerFocus(open)).toBe('closes');
		expect(brnSelectTriggerFocus(measuring(open))).toBe('closes');
		expect(brnSelectTriggerFocus(refusedOpen)).toBe('ignored');
		expect(brnSelectTriggerFocus(openedWith({ openInput: 'touch' }))).toBe('ignored');
		expect(brnSelectTriggerFocus(openedWith({ alignItemWithTrigger: false }))).toBe('ignored');
		expect(brnSelectTriggerFocus(after(open, [{ type: 'popup-closed' }]))).toBe('ignored');
		expect(brnSelectTriggerFocus(closed)).toBe('ignored');
	});

	it('leaves closing on trigger focus to the popover, which knows whether the opening press brought the focus', () => {
		const focused: Event = { type: 'trigger-focused' };
		expect(describeResult(step(open, focused).result)).toBe('-');
		expect(describeResult(step(refusedOpen, focused).result)).toBe('-');
		expect(describeResult(step(openedWith({ alignItemWithTrigger: false }), focused).result)).toBe('-');
		expect(describeResult(step(openedWith({ openInput: 'touch' }), focused).result)).toBe('-');
		expect(describeResult(step(after(open, [{ type: 'popup-closed' }]), focused).result)).toBe('-');
		expect(describeResult(step(closed, focused).result)).toBe('-');
	});

	it('the model itself commands no close on trigger focus', () => {
		expect(step(open, { type: 'trigger-focused' }).commands).toEqual([]);
	});

	it('forceMounted: mounts the items before the first open', () => {
		expect(brnSelectItemsMounted(closed, CONTEXT)).toBe(false);
		expect(brnSelectItemsMounted(after(closed, [{ type: 'trigger-focused' }]), CONTEXT)).toBe(true);
	});

	it('forceMounted: the items stay mounted after the popup has closed', () => {
		const reclosed = after(closed, [opening, { type: 'popup-closed' }, { type: 'popup-hidden' }]);
		expect(brnSelectItemsMounted(reclosed, CONTEXT)).toBe(true);
	});

	it('itemsMounted on-focus: the first trigger focus asks the engine to keep the items, later ones do not', () => {
		const focused = step(closed, { type: 'trigger-focused' });
		expect(describeCommands(focused.commands)).toBe('keep items mounted');
		expect(step(focused.state, { type: 'trigger-focused' }).commands).toEqual([]);
	});

	it('itemsMounted on-open: the items are mounted only while the popup is open or closing', () => {
		const onOpen: Context = { ...CONTEXT, itemsMounted: 'on-open' };
		const focused = step(closed, { type: 'trigger-focused' }, onOpen);
		expect(focused.commands).toEqual([]);
		expect(brnSelectItemsMounted(focused.state, onOpen)).toBe(false);
		expect(brnSelectItemsMounted(open, onOpen)).toBe(true);
		expect(brnSelectKeepsItemsMounted(open, onOpen)).toBe(false);
		const reclosed = after(open, [{ type: 'popup-closed' }, { type: 'popup-hidden' }]);
		expect(brnSelectItemsMounted(reclosed, onOpen)).toBe(false);
	});

	it('itemsMounted always: the items are mounted before anything happened and nothing has to be asked', () => {
		const always: Context = { ...CONTEXT, itemsMounted: 'always' };
		expect(brnSelectItemsMounted(closed, always)).toBe(true);
		expect(brnSelectKeepsItemsMounted(closed, always)).toBe(true);
		expect(step(closed, { type: 'trigger-focused' }, always).commands).toEqual([]);
		expect(brnSelectKeepsItemsMounted({ kind: 'destroyed' }, always)).toBe(false);
	});

	it('itemsMounted on-focus: the engine keeps the items once they were wanted, also after a close', () => {
		expect(brnSelectKeepsItemsMounted(closed, CONTEXT)).toBe(false);
		expect(brnSelectKeepsItemsMounted(open, CONTEXT)).toBe(true);
		const reclosed = after(open, [{ type: 'popup-closed' }, { type: 'popup-hidden' }]);
		expect(brnSelectKeepsItemsMounted(reclosed, CONTEXT)).toBe(true);
	});
});

describe('select/root/SelectRoot.tsx syncSelectedIndex while open', () => {
	const cherry: Event = { type: 'value-changed', value: single('cherry'), source: 'written' };
	const relisted: Event = changed(entry('a', 'Apple'));

	it('gives the same selected index for the same events in any order', () => {
		const one = after(settled(single('banana')), [cherry, relisted, { type: 'trigger-focused' }]);
		const other = after(settled(single('banana')), [relisted, { type: 'trigger-focused' }, cherry]);
		expect(brnSelectSelectedIndex(one, CONTEXT)).toBe(1);
		expect(brnSelectSelectedIndex(other, CONTEXT)).toBe(1);
	});

	it('elects the first selected item when the held item leaves the list', () => {
		const left = after(open, [cherry, removed('b')]);
		expect(brnSelectSelectedIndex(left, CONTEXT)).toBe(1);
	});

	it('holds nothing for a popup opened without a selection and follows the first value set while open', () => {
		const state = after(opened(single(null)), [cherry]);
		expect(brnSelectSelectedIndex(state, CONTEXT)).toBe(2);
	});
});

describe('selection mode', () => {
	it('ignores a value of the other mode, so a select never changes mode in place', () => {
		const result = step(closed, { type: 'value-changed', value: multiple('cherry'), source: 'written' });
		expect(describeResult(result.result)).toBe('ignored');
		expect(result.state).toBe(closed);
		expect(
			describeResult(
				step(opened(multiple()), { type: 'value-changed', value: single('cherry'), source: 'written' }).result,
			),
		).toBe('ignored');
	});
});

describe('popup announcements out of order', () => {
	it('popup-hidden without popup-closed still closes the model and stops its timers', () => {
		const scrolling = after(open, [{ type: 'arrow-hovered', direction: 'down', moved: true, arrowHeight: px(10) }]);
		const result = step(scrolling, { type: 'popup-hidden' });
		expect(result.state).toMatchObject({ kind: 'closed' });
		expect(describeCommands(result.commands)).toBe('cancel selection-guard, cancel scroll-tick');
	});

	it.each([
		['popup-closed', closed],
		['popup-closed', after(open, [{ type: 'popup-closed' }])],
		['popup-hidden', closed],
		['popup-opened', open],
	] as const)('reports %s as ignored when the model is already there', (type, state: State) => {
		const result = step(state, { type });
		expect(describeResult(result.result)).toBe('ignored');
		expect(result.state).toBe(state);
	});
});

describe('select/item/SelectItem.tsx commitSelection and the engine', () => {
	const touch: Event = {
		type: 'item-clicked',
		key: 'a',
		click: { kind: 'pointer', pointerType: 'touch' },
		cause: 'click',
	};

	it('tells the item that a single selection closes the popup, and commands no close itself', () => {
		const result = step(open, touch);
		expect(result.result.request).toBe('close');
		expect(result.commands.map((command) => command.type)).toEqual(['propose-change']);
	});

	it('keeps the popup of a multiple select open', () => {
		expect(step(opened(multiple('banana')), touch).result.request).toBe('none');
	});

	it.each([{ disabled: true }, { readOnly: true }])('does not close while the root is %o', (context) => {
		expect(step(open, touch, context).result.request).toBe('none');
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
		const destroyed = after(open, [{ type: 'destroyed' }]);
		expect(step(destroyed, opening)).toEqual({
			state: { kind: 'destroyed' },
			commands: [],
			result: { handled: false, stops: false, request: 'none', decision: 'ignored' },
		});
	});

	it('cancels the running timers when destroyed while auto-scrolling', () => {
		const scrolling = after(open, [{ type: 'arrow-hovered', direction: 'down', moved: true, arrowHeight: px(10) }]);
		expect(describeCommands(step(scrolling, { type: 'destroyed' }).commands)).toBe(
			'cancel selection-guard, cancel scroll-tick',
		);
	});
});

describe('select opening highlight', () => {
	const empty = listed(single(null));
	const anchorOf = (state: State) => (state.kind === 'destroyed' ? null : brnSelectOpenAnchor(state, CONTEXT));
	const arrow = (key: 'ArrowUp' | 'ArrowDown'): Event => ({
		type: 'key-pressed',
		press: { on: { kind: 'trigger' }, key, modifiers: [], composing: false, at: 1000 },
		cause: 'keydown',
	});
	const byArrow: Partial<Context> = { openInput: 'keyboard', openAction: 'list-navigation' };
	const byEnter: Partial<Context> = { openInput: 'keyboard', openAction: 'activate' };
	const byProgram: Partial<Context> = { openInput: null, openAction: null };

	it('opens on the last item after an ArrowUp opening when nothing is selected', () => {
		expect(anchorOf(after(empty, [arrow('ArrowUp'), opening], byArrow))).toEqual({ kind: 'last' });
	});

	it('opens on the first item after an ArrowDown opening when nothing is selected', () => {
		expect(anchorOf(after(empty, [arrow('ArrowDown'), opening], byArrow))).toEqual({ kind: 'first' });
	});

	it('opens on the first item when a keyboard activation of the trigger opens it', () => {
		expect(anchorOf(after(empty, [opening], byEnter))).toEqual({ kind: 'first' });
	});

	it('opens without a highlight when a pointer or the program opens it', () => {
		expect(anchorOf(after(empty, [opening]))).toEqual({ kind: 'none' });
		expect(anchorOf(after(empty, [opening], { openInput: 'touch' }))).toEqual({ kind: 'none' });
		expect(anchorOf(after(empty, [opening], byProgram))).toEqual({ kind: 'none' });
	});

	it('lets the selected item win over the opening key', () => {
		expect(anchorOf(after(closed, [arrow('ArrowUp'), opening], byArrow))).toEqual({
			kind: 'item',
			key: 'b',
		});
	});

	it('forgets the opening once the popup closes, so a later opening does not inherit it', () => {
		const closedAgain = after(
			empty,
			[arrow('ArrowUp'), opening, { type: 'popup-closed' }, { type: 'popup-hidden' }],
			byArrow,
		);
		expect(anchorOf(after(closedAgain, [opening], byProgram))).toEqual({ kind: 'none' });
	});

	it('leaves nothing behind when the popover refuses the press: a later open by a pointer or the program highlights nothing', () => {
		const refused = after(empty, [arrow('ArrowUp')], byArrow);
		expect(anchorOf(after(refused, [opening]))).toEqual({ kind: 'none' });
		expect(anchorOf(after(refused, [opening], byProgram))).toEqual({ kind: 'none' });
		expect(anchorOf(after(refused, [opening], byEnter))).toEqual({ kind: 'first' });
	});

	it('takes the latest arrow key when the popup did not open in between', () => {
		const down = after(empty, [arrow('ArrowUp'), arrow('ArrowDown'), opening], byArrow);
		expect(anchorOf(down)).toEqual({ kind: 'first' });
	});
});
