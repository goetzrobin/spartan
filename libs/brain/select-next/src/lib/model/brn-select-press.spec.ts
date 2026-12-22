import { describe, expect, it } from 'vitest';
import { brnSelectItemDisabled } from './brn-select-derived';
import { brnSelectDragPassed } from './brn-select-press';
import {
	after,
	CONTEXT,
	type Context,
	describeCommands,
	type Event,
	multiple,
	opened,
	px,
	single,
	type State,
	step,
} from './brn-select-table-fixture.test';

const open = opened(single('banana'));
const release = (key: string): Event => ({ type: 'item-released', key });
const mouseClick = (key: string): Event => ({
	type: 'item-clicked',
	key,
	click: { kind: 'pointer', pointerType: 'mouse' },
	cause: 'click',
});

function releasedOn(state: State, key: string, context: Partial<Context> = {}): string {
	const released = step(state, release(key), context);
	const asked = `${describeCommands(released.commands)} | ${released.result.request}`;
	return `${asked} | ${commandsOf(released.state, mouseClick(key), context)}`;
}

function commandsOf(state: State, event: Event, context: Partial<Context> = {}): string {
	return describeCommands(step(state, event, context).commands);
}

describe('select/trigger/SelectTrigger.tsx SELECTED_DELAY', () => {
	it('starts the 400 ms guard when the popup opens', () => {
		const result = step(after(open, [{ type: 'popup-closed' }]), { type: 'popup-opened' });
		expect(describeCommands(result.commands)).toBe(
			'lit none@-1 none, start selection-guard 400, settle opening 2, lit b@1 none, focus b',
		);
	});

	it('ignores a mouse release over an item until the guard has elapsed', () => {
		expect(commandsOf(open, release('a'))).toBe('-');
		expect(commandsOf(open, release('b'))).toBe('-');
	});

	it('lets a release select both a selected and an unselected item after the guard', () => {
		const ready = after(open, [{ type: 'selection-guard-elapsed' }]);
		expect(releasedOn(ready, 'a')).toBe('focus a still | mouse-click | propose apple item-press by=click');
		expect(releasedOn(ready, 'b')).toBe('focus b still | mouse-click | propose banana item-press by=click');
	});

	it('guards again after the popup closes and reopens', () => {
		const reopened = after(open, [
			{ type: 'selection-guard-elapsed' },
			{ type: 'popup-closed' },
			{ type: 'popup-opened' },
		]);
		expect(commandsOf(reopened, release('a'))).toBe('-');
	});
});

describe('select/item/SelectItem.tsx drag selection', () => {
	it('onPointerMove: 8 px of vertical drag allow a release on an unselected item before the guard', () => {
		const short = after(open, [{ type: 'item-dragged', dy: px(7) }]);
		const long = after(short, [{ type: 'item-dragged', dy: px(1) }]);
		expect(commandsOf(short, release('a'))).toBe('-');
		expect(releasedOn(long, 'a')).toBe('focus a still | mouse-click | propose apple item-press by=click');
	});

	it('onPointerMove: drag upwards counts the same as drag downwards', () => {
		expect(brnSelectDragPassed(px(-8), px(8))).toBe(true);
		expect(brnSelectDragPassed(px(-7.9), px(8))).toBe(false);
	});

	it('onPointerMove: a drag never allows a release on the selected item', () => {
		const dragged = after(open, [{ type: 'item-dragged', dy: px(40) }]);
		expect(commandsOf(dragged, release('b'))).toBe('-');
	});

	it('onMouseUp: a release resets the drag distance', () => {
		const released = after(open, [{ type: 'item-dragged', dy: px(5) }, release('a')]);
		expect(released).toMatchObject({ gesture: { guard: { kind: 'guarded', dragPx: 0 } } });
	});

	it('onMouseUp: leaves a press that started on the item to its click', () => {
		const ready = after(open, [
			{ type: 'selection-guard-elapsed' },
			{ type: 'item-pointer-down', key: 'a', pointerType: 'mouse' },
		]);
		expect(commandsOf(ready, release('a'))).toBe('-');
		expect(commandsOf(after(ready, [release('a')]), mouseClick('a'))).toBe('propose apple item-press by=click');
	});

	it('onMouseUp: takes a second release on the item when its click never came', () => {
		const ready = after(open, [{ type: 'selection-guard-elapsed' }, release('a')]);
		expect(step(ready, release('a')).result.request).toBe('mouse-click');
	});

	it('onMouseUp: asks for the click of the pointer that is over the item', () => {
		const pen = after(open, [
			{ type: 'selection-guard-elapsed' },
			{ type: 'item-entered', key: 'a', pointerType: 'pen' },
		]);
		expect(step(pen, release('a')).result.request).toBe('pen-click');
	});

	it('onMouseUp: ignores touch and disabled items', () => {
		const ready = after(open, [{ type: 'selection-guard-elapsed' }]);
		const touched = after(ready, [{ type: 'item-entered', key: 'a', pointerType: 'touch' }]);
		expect(commandsOf(touched, release('a'))).toBe('-');
		const pressed = after(ready, [{ type: 'item-pointer-down', key: 'b', pointerType: 'touch' }, release('b')]);
		expect(commandsOf(pressed, release('a'))).toBe('-');
		const entered = after(touched, [{ type: 'item-entered', key: 'a', pointerType: 'mouse' }]);
		expect(releasedOn(entered, 'a')).toBe('focus a still | mouse-click | propose apple item-press by=click');
		expect(commandsOf(ready, release('d'))).toBe('-');
	});

	it('onMouseUp: a filterable select commits without moving focus to the item', () => {
		const ready = after(open, [{ type: 'selection-guard-elapsed' }]);
		expect(releasedOn(ready, 'a', { filterable: true })).toBe('- | mouse-click | propose apple item-press by=click');
	});
});

describe('select/item/SelectItem.tsx onClick', () => {
	it('a mouse click must start on the item, because an aligned popup opens under the cursor', () => {
		expect(commandsOf(open, mouseClick('a'))).toBe('-');
		const pressed = after(open, [{ type: 'item-pointer-down', key: 'a', pointerType: 'mouse' }]);
		expect(commandsOf(pressed, mouseClick('a'))).toBe('propose apple item-press by=click');
		expect(commandsOf(pressed, mouseClick('c'))).toBe('-');
	});

	it('a click consumes the press, so the next click needs its own pointer down', () => {
		const clicked = after(open, [{ type: 'item-pointer-down', key: 'a', pointerType: 'mouse' }, mouseClick('a')]);
		expect(commandsOf(clicked, mouseClick('a'))).toBe('-');
	});

	it('a touch click commits without a pointer down on the item', () => {
		const touch: Event = {
			type: 'item-clicked',
			key: 'a',
			click: { kind: 'pointer', pointerType: 'touch' },
			cause: 'click',
		};
		expect(commandsOf(open, touch)).toBe('propose apple item-press by=click');
	});

	it.each([
		{ pointerData: true, highlighted: false, commits: true },
		{ pointerData: false, highlighted: true, commits: true },
		{ pointerData: false, highlighted: false, commits: false },
	])('a virtual click with pointerData $pointerData on a highlighted $highlighted item commits $commits', (c) => {
		const click: Event = {
			type: 'item-clicked',
			key: 'a',
			click: { kind: 'virtual', pointerData: c.pointerData },
			cause: 'click',
		};
		const hover: Event = { type: 'item-hovered', key: c.highlighted ? 'a' : 'c', pointerType: 'mouse', moved: true };
		expect(step(after(open, [hover]), click).commands.length > 0).toBe(c.commits);
	});

	it('a filterable popup never covers the trigger, so every mouse click commits', () => {
		expect(commandsOf(open, mouseClick('a'), { filterable: true })).toBe('propose apple item-press by=click');
	});

	it('a disabled item commits nothing', () => {
		const pressed = after(open, [{ type: 'item-pointer-down', key: 'd', pointerType: 'mouse' }]);
		expect(commandsOf(pressed, mouseClick('d'))).toBe('-');
	});
});

describe('the click that a key activation echoes', () => {
	const enter: Event = {
		type: 'key-pressed',
		press: { on: { kind: 'item', key: 'c' }, key: 'Enter', modifiers: [], at: 1000 },
		cause: 'keydown',
	};
	const virtualClick = (key: string): Event => ({
		type: 'item-clicked',
		key,
		click: { kind: 'virtual', pointerData: true },
		cause: 'click',
	});
	const ready = after(opened(multiple('banana')), [{ type: 'selection-guard-elapsed' }]);

	it('a key activation commits, clicks the item and expects that one click back', () => {
		const pressed = step(ready, enter);
		expect(describeCommands(pressed.commands)).toBe('propose [banana cherry] item-press toggled=c by=keydown, click c');
		expect(pressed.state).toMatchObject({ activation: { kind: 'echoing', key: 'c' } });
	});

	it('the echoed click commits nothing and is consumed, while the key still counts as held', () => {
		const echoed = step(step(ready, enter).state, virtualClick('c'));
		expect(echoed.commands).toEqual([]);
		expect(echoed.result.handled).toBe(true);
		expect(echoed.state).toMatchObject({ activation: { kind: 'held', key: 'c' } });
	});

	it('a real virtual click on the same item while the key is held is not swallowed', () => {
		const held = after(ready, [enter, virtualClick('c'), { type: 'echo-ended' }]);
		expect(held).toMatchObject({ activation: { kind: 'held', key: 'c' } });
		expect(commandsOf(held, virtualClick('c'))).toBe('propose [banana cherry] item-press toggled=c by=click');
	});

	it('a click that never came back stops being expected when the runner has clicked', () => {
		const ended = step(step(ready, enter).state, { type: 'echo-ended' });
		expect(ended.state).toMatchObject({ activation: { kind: 'held', key: 'c' } });
		expect(commandsOf(ended.state, virtualClick('c'))).toBe('propose [banana cherry] item-press toggled=c by=click');
		expect(step(ended.state, { type: 'echo-ended' }).result.decision).toBe('ignored');
	});

	it('a virtual click on another item is never taken for the echo', () => {
		expect(commandsOf(step(ready, enter).state, virtualClick('a'))).toBe(
			'propose [banana apple] item-press toggled=a by=click',
		);
	});

	it('a repeat of the held key does nothing, also after the echo was consumed', () => {
		const held = after(ready, [enter, virtualClick('c'), { type: 'echo-ended' }]);
		expect(step(held, enter).commands).toEqual([]);
	});
});

describe('whether an item is disabled', () => {
	const ready = after(open, [
		{ type: 'selection-guard-elapsed' },
		{ type: 'item-pointer-down', key: 'a', pointerType: 'mouse' },
	]);
	const enterOn = (key: string): Event => ({
		type: 'key-pressed',
		press: { on: { kind: 'item', key }, key: 'Enter', modifiers: [], at: 1000 },
		cause: 'keydown',
	});

	it('is one answer, from the entry of the item and from the select', () => {
		expect(brnSelectItemDisabled(open, 'a', CONTEXT)).toBe(false);
		expect(brnSelectItemDisabled(open, 'd', CONTEXT)).toBe(true);
		expect(brnSelectItemDisabled(open, 'a', { ...CONTEXT, disabled: true })).toBe(true);
		expect(brnSelectItemDisabled(open, 'unlisted', CONTEXT)).toBe(false);
		expect(brnSelectItemDisabled({ kind: 'destroyed' }, 'a', CONTEXT)).toBe(false);
	});

	it('an item of a disabled select takes no click, no release and no activation key', () => {
		expect(commandsOf(ready, mouseClick('a'))).toBe('propose apple item-press by=click');
		expect(commandsOf(ready, mouseClick('a'), { disabled: true })).toBe('-');
		expect(commandsOf(after(open, [{ type: 'selection-guard-elapsed' }]), release('a'), { disabled: true })).toBe('-');
		expect(step(ready, enterOn('a'), { disabled: true }).result.decision).toBe('ignored');
	});
});

describe('the gesture over the list, one state', () => {
	const gestureOf = (state: State) => (state.kind === 'open' ? state.gesture : null);
	const down = (key: string, pointerType: 'mouse' | 'touch'): Event => ({
		type: 'item-pointer-down',
		key,
		pointerType,
	});

	it('starts idle with a mouse, guarded, and no drag distance', () => {
		expect(gestureOf(open)).toEqual({ kind: 'idle', pointerType: 'mouse', guard: { kind: 'guarded', dragPx: 0 } });
	});

	it('has a drag distance only while the guard is up', () => {
		const short = after(open, [{ type: 'item-dragged', dy: px(5) }]);
		expect(gestureOf(short)).toEqual({ kind: 'idle', pointerType: 'mouse', guard: { kind: 'guarded', dragPx: 5 } });
		const long = after(short, [{ type: 'item-dragged', dy: px(5) }]);
		expect(gestureOf(long)).toEqual({ kind: 'idle', pointerType: 'mouse', guard: { kind: 'dragged' } });
		expect(gestureOf(after(long, [{ type: 'item-dragged', dy: px(50) }]))).toEqual(gestureOf(long));
		const elapsed = after(short, [{ type: 'selection-guard-elapsed' }]);
		expect(gestureOf(elapsed)).toEqual({ kind: 'idle', pointerType: 'mouse', guard: { kind: 'unguarded' } });
		expect(gestureOf(after(elapsed, [{ type: 'item-dragged', dy: px(50) }]))).toEqual(gestureOf(elapsed));
	});

	it('names the pressed item with the pointer that pressed it, until its click', () => {
		const pressing = after(open, [down('a', 'touch')]);
		expect(gestureOf(pressing)).toEqual({
			kind: 'pressing',
			key: 'a',
			pointerType: 'touch',
			guard: { kind: 'guarded', dragPx: 0 },
		});
		const clicked = after(pressing, [
			{ type: 'item-clicked', key: 'c', click: { kind: 'pointer', pointerType: 'touch' }, cause: 'click' },
		]);
		expect(gestureOf(clicked)).toMatchObject({ kind: 'idle', pointerType: 'touch' });
	});

	it('keeps the pressed item when the pointer type changes or the guard elapses', () => {
		const pressing = after(open, [
			down('a', 'mouse'),
			{ type: 'item-entered', key: 'a', pointerType: 'pen' },
			{ type: 'selection-guard-elapsed' },
		]);
		expect(gestureOf(pressing)).toEqual({
			kind: 'pressing',
			key: 'a',
			pointerType: 'pen',
			guard: { kind: 'unguarded' },
		});
	});

	it('starts the drag distance again at a press on an item and at a release', () => {
		const dragged = after(open, [{ type: 'item-dragged', dy: px(5) }]);
		expect(gestureOf(after(dragged, [down('a', 'mouse')]))).toMatchObject({ guard: { kind: 'guarded', dragPx: 0 } });
		expect(gestureOf(after(dragged, [release('a')]))).toMatchObject({ guard: { kind: 'guarded', dragPx: 0 } });
	});
});
