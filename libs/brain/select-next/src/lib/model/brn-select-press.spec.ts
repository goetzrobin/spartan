import { describe, expect, it } from 'vitest';
import { brnSelectDragPassed } from './brn-select-press';
import {
	after,
	type Context,
	describeCommands,
	type Event,
	opened,
	px,
	single,
	type State,
	step,
} from './brn-select-table-fixture.test';

const open = opened(single('banana'));
const release = (key: string): Event => ({ type: 'item-released', key, pointerType: 'mouse' });
const mouseClick = (key: string): Event => ({
	type: 'item-clicked',
	key,
	click: { kind: 'pointer', pointerType: 'mouse' },
});

function commandsOf(state: State, event: Event, context: Partial<Context> = {}): string {
	return describeCommands(step(state, event, context).commands);
}

describe('select/trigger/SelectTrigger.tsx SELECTED_DELAY', () => {
	it('starts the 400 ms guard when the popup opens', () => {
		const result = step(after(open, [{ type: 'popup-closed', cause: 'other' }]), {
			type: 'popup-opened',
			method: 'mouse',
			pressed: true,
		});
		expect(describeCommands(result.commands)).toBe('start selection-guard 400');
	});

	it('ignores a mouse release over an item until the guard has elapsed', () => {
		expect(commandsOf(open, release('a'))).toBe('-');
		expect(commandsOf(open, release('b'))).toBe('-');
	});

	it('lets a release select both a selected and an unselected item after the guard', () => {
		const ready = after(open, [{ type: 'selection-guard-elapsed' }]);
		expect(commandsOf(ready, release('a'))).toBe('focus a, propose apple item-press, close item-press');
		expect(commandsOf(ready, release('b'))).toBe('focus b, propose banana item-press, close item-press');
	});

	it('guards again after the popup closes and reopens', () => {
		const reopened = after(open, [
			{ type: 'selection-guard-elapsed' },
			{ type: 'popup-closed', cause: 'other' },
			{ type: 'popup-opened', method: 'mouse', pressed: true },
		]);
		expect(commandsOf(reopened, release('a'))).toBe('-');
	});
});

describe('select/item/SelectItem.tsx drag selection', () => {
	it('onPointerMove: 8 px of vertical drag allow a release on an unselected item before the guard', () => {
		const short = after(open, [{ type: 'item-dragged', dy: px(7) }]);
		const long = after(short, [{ type: 'item-dragged', dy: px(1) }]);
		expect(commandsOf(short, release('a'))).toBe('-');
		expect(commandsOf(long, release('a'))).toBe('focus a, propose apple item-press, close item-press');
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
		expect(released).toMatchObject({ dragPx: 0 });
	});

	it('onMouseUp: leaves a press that started on the item to its click', () => {
		const ready = after(open, [{ type: 'selection-guard-elapsed' }, { type: 'item-pointer-down', key: 'a' }]);
		expect(commandsOf(ready, release('a'))).toBe('-');
		expect(commandsOf(after(ready, [release('a')]), mouseClick('a'))).toBe(
			'propose apple item-press, close item-press',
		);
	});

	it('onMouseUp: ignores touch and disabled items', () => {
		const ready = after(open, [{ type: 'selection-guard-elapsed' }]);
		expect(commandsOf(ready, { type: 'item-released', key: 'a', pointerType: 'touch' })).toBe('-');
		expect(commandsOf(ready, release('d'))).toBe('-');
	});

	it('onMouseUp: a filterable select commits without moving focus to the item', () => {
		const ready = after(open, [{ type: 'selection-guard-elapsed' }]);
		expect(commandsOf(ready, release('a'), { filterable: true })).toBe('propose apple item-press, close item-press');
	});
});

describe('select/item/SelectItem.tsx onClick', () => {
	it('a mouse click must start on the item, because an aligned popup opens under the cursor', () => {
		expect(commandsOf(open, mouseClick('a'))).toBe('-');
		const pressed = after(open, [{ type: 'item-pointer-down', key: 'a' }]);
		expect(commandsOf(pressed, mouseClick('a'))).toBe('propose apple item-press, close item-press');
		expect(commandsOf(pressed, mouseClick('c'))).toBe('-');
	});

	it('a click consumes the press, so the next click needs its own pointer down', () => {
		const clicked = after(open, [{ type: 'item-pointer-down', key: 'a' }, mouseClick('a')]);
		expect(commandsOf(clicked, mouseClick('a'))).toBe('-');
	});

	it('a touch click commits without a pointer down on the item', () => {
		const touch: Event = { type: 'item-clicked', key: 'a', click: { kind: 'pointer', pointerType: 'touch' } };
		expect(commandsOf(open, touch)).toBe('propose apple item-press, close item-press');
	});

	it.each([
		{ pointerData: true, highlighted: false, commits: true },
		{ pointerData: false, highlighted: true, commits: true },
		{ pointerData: false, highlighted: false, commits: false },
	])('a virtual click with pointerData $pointerData on a highlighted $highlighted item commits $commits', (c) => {
		const click: Event = {
			type: 'item-clicked',
			key: 'a',
			click: { kind: 'virtual', pointerData: c.pointerData, highlighted: c.highlighted },
		};
		expect(step(open, click).commands.length > 0).toBe(c.commits);
	});

	it('a filterable popup never covers the trigger, so every mouse click commits', () => {
		expect(commandsOf(open, mouseClick('a'), { filterable: true })).toBe('propose apple item-press, close item-press');
	});

	it('a disabled item commits nothing', () => {
		const pressed = after(open, [{ type: 'item-pointer-down', key: 'd' }]);
		expect(commandsOf(pressed, mouseClick('d'))).toBe('-');
	});
});

describe('select/trigger/SelectTrigger.tsx onMouseDown', () => {
	const released = (over: 'trigger' | 'popup' | 'elsewhere'): Event => ({ type: 'press-released', over });

	it('closes with cancel-open when the opening press is released outside the trigger and the popup', () => {
		expect(commandsOf(open, released('elsewhere'))).toBe('close cancel-open');
	});

	it.each(['trigger', 'popup'] as const)('stays open when the opening press is released over the %s', (over) => {
		expect(commandsOf(open, released(over))).toBe('-');
	});

	it('listens once: a second release elsewhere changes nothing', () => {
		expect(commandsOf(after(open, [released('popup')]), released('elsewhere'))).toBe('-');
	});

	it('does not listen when the popup was not opened by a press on the trigger', () => {
		const keyboard = after(open, [
			{ type: 'popup-closed', cause: 'other' },
			{ type: 'popup-opened', method: 'keyboard', pressed: false },
		]);
		expect(commandsOf(keyboard, released('elsewhere'))).toBe('-');
	});
});
