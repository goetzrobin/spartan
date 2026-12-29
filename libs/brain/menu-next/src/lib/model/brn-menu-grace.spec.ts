import { brnMs } from '@spartan-ng/brain/core';
import { BRN_FILTER_NO_KEY_RESULT } from '@spartan-ng/brain/core/pure';
import { describe, expect, it } from 'vitest';
import {
	brnMenuGraceIdled,
	brnMenuGraceLeftItem,
	brnMenuGracePointer,
	brnMenuGraceRested,
	brnMenuGraceStarted,
} from './brn-menu-grace';
import { type BrnMenuGrace, brnMenuGraceActive } from './brn-menu-model';
import {
	after,
	BESIDE_ROW,
	context,
	ENTRIES,
	EXIT,
	INSIDE,
	INSIDE_NEXT,
	type Item,
	OUTSIDE,
	ROWS,
	SUBMENU_BOX,
	type TestEvent,
	type TestState,
	TRIGGER_BOX,
} from './brn-menu-table-fixture.test';
import { nextBrnMenuState } from './brn-menu-update';

const browsing: TestEvent[] = [
	...['a', 'b', 'c'].map((item): TestEvent => ({ type: 'item-registered', item })),
	{ type: 'opening', highlight: 'none' },
	{ type: 'rendered', open: true, focus: 'outside', entries: ENTRIES },
	{ type: 'item-focused', item: 'c' },
];
const LEFT = {
	item: 'c',
	toSubmenu: false,
	exit: EXIT,
	from: TRIGGER_BOX,
	to: SUBMENU_BOX,
	pointerReversal: 'ignored',
} as const;
const started: TestEvent = { type: 'trigger-pointer-left', ...LEFT };
const inside: TestEvent = { type: 'pointer-moved', point: INSIDE, item: 'a', focusable: false };
const send = (state: TestState, event: TestEvent) => nextBrnMenuState(state, event, context);
const REST = brnMs(100);
const IDLE = brnMs(150);
const idleStart = { type: 'start-timer', timer: 'grace-idle', ms: IDLE, item: 'c' };
const idleCancel = { type: 'cancel-timer', timer: 'grace-idle' };
const restCancel = { type: 'cancel-timer', timer: 'grace-rest' };

describe('grace start', () => {
	it('holds a polygon from the exit point toward the submenu and starts the idle wait for its trigger', () => {
		const step = brnMenuGraceStarted<Item>({ kind: 'none' }, LEFT, IDLE);
		expect(step.grace.kind).toBe('idling');
		expect(step.commands).toEqual([idleStart]);
		expect(brnMenuGraceActive(after(...browsing, started))).toBe(true);
	});

	it('arms nothing when the submenu has no popup to aim at', () => {
		expect(brnMenuGraceStarted<Item>({ kind: 'none' }, { ...LEFT, to: null }, IDLE).grace).toEqual({ kind: 'none' });
	});

	it('cancels a pending rest when a new grace starts', () => {
		const step = send(after(...browsing, started, inside), started);
		expect(step.commands).toEqual([restCancel, idleStart]);
	});

	it('does not start before the menu has rendered', () => {
		expect(brnMenuGraceActive(after(...browsing.slice(0, 4), started))).toBe(false);
	});
});

describe('grace inside', () => {
	it('blocks the pointer and starts the rest timer for the item under it', () => {
		const step = send(after(...browsing, started), inside);
		expect(step.result).toEqual({ pointer: 'blocked', key: BRN_FILTER_NO_KEY_RESULT });
		expect(step.commands).toEqual([idleCancel, { type: 'start-timer', timer: 'grace-rest', ms: REST, item: 'a' }]);
	});

	it('restarts the rest timer on every move inside, for the new item', () => {
		const step = send(after(...browsing, started, inside), {
			type: 'pointer-moved',
			point: INSIDE_NEXT,
			item: null,
			focusable: false,
		});
		expect(step.result).toEqual({ pointer: 'blocked', key: BRN_FILTER_NO_KEY_RESULT });
		expect(step.commands).toEqual([
			{ type: 'cancel-timer', timer: 'grace-rest' },
			{ type: 'start-timer', timer: 'grace-rest', ms: REST, item: null },
		]);
	});

	it('takes the rest duration from the context', () => {
		const held: BrnMenuGrace<Item> = brnMenuGraceStarted<Item>({ kind: 'none' }, LEFT, IDLE).grace;
		expect(brnMenuGracePointer(held, INSIDE, 'a', brnMs(250)).commands).toEqual([
			idleCancel,
			{ type: 'start-timer', timer: 'grace-rest', ms: brnMs(250), item: 'a' },
		]);
	});
});

describe('grace outside', () => {
	it('ends the grace and lets the pointer through', () => {
		const step = send(after(...browsing, started), {
			type: 'pointer-moved',
			point: OUTSIDE,
			item: 'a',
			focusable: false,
		});
		expect(step.result).toEqual({ pointer: 'free', key: BRN_FILTER_NO_KEY_RESULT });
		expect(brnMenuGraceActive(step.state)).toBe(false);
	});

	it('cancels a pending rest when the pointer leaves the polygon', () => {
		const step = send(after(...browsing, started, inside), {
			type: 'pointer-moved',
			point: OUTSIDE,
			item: 'a',
			focusable: false,
		});
		expect(step.commands).toEqual([{ type: 'cancel-timer', timer: 'grace-rest' }]);
	});

	it('lets every move through when no grace is armed', () => {
		expect(send(after(...browsing), inside).result).toEqual({ pointer: 'free', key: BRN_FILTER_NO_KEY_RESULT });
	});

	it('ends on popup-unmounted and cancels a pending rest', () => {
		const step = send(after(...browsing, started, inside), { type: 'popup-unmounted' });
		expect(brnMenuGraceActive(step.state)).toBe(false);
		expect(step.commands).toEqual([restCancel]);
	});

	it('keeps the polygon when the pointer leaves the popup, and waits for it to land', () => {
		const step = send(after(...browsing, started, inside), { type: 'popup-pointer-left' });
		expect(brnMenuGraceActive(step.state)).toBe(true);
		expect(step.commands).toEqual([restCancel, idleStart]);
	});

	it('blocks a pointer that enters an item inside the polygon and starts the rest for it', () => {
		const step = send(after(...browsing, started), {
			type: 'pointer-entered',
			point: INSIDE,
			item: 'a',
			hover: 'immediate',
		});
		expect(step.result).toEqual({ pointer: 'blocked', key: BRN_FILTER_NO_KEY_RESULT });
		expect(step.commands).toEqual([idleCancel, { type: 'start-timer', timer: 'grace-rest', ms: 100, item: 'a' }]);
	});
});

describe('grace rest', () => {
	it('focuses the hovered item without scrolling and tells it the pointer rested on it', () => {
		const step = send(after(...browsing, started, inside), { type: 'rest-elapsed', item: 'a' });
		expect(step.commands).toEqual([
			{ type: 'focus-item', item: 'a', scroll: 'none' },
			{ type: 'item-rested', item: 'a' },
		]);
		expect(brnMenuGraceActive(step.state)).toBe(false);
	});

	it('stops the rest when the pointer leaves the item it rests on and keeps the corridor', () => {
		const left: TestEvent = { type: 'pointer-left-item', item: 'a', toItem: true, submenuOpen: false };
		const step = send(after(...browsing, started, inside), left);
		expect(step.commands).toEqual([restCancel]);
		expect(step.state.kind === 'browsing' && step.state.grace.kind).toBe('armed');
		expect(send(step.state, { type: 'rest-elapsed', item: 'a' }).commands).toEqual([]);
		const next = send(step.state, { type: 'pointer-moved', point: INSIDE_NEXT, item: 'b', focusable: false });
		expect(next.result).toEqual({ pointer: 'blocked', key: BRN_FILTER_NO_KEY_RESULT });
		expect(next.commands).toEqual([{ type: 'start-timer', timer: 'grace-rest', ms: 100, item: 'b' }]);
	});

	it('keeps the rest when the pointer leaves another item than the one it rests on', () => {
		const resting = after(...browsing, started, inside);
		const left: TestEvent = { type: 'pointer-left-item', item: 'b', toItem: true, submenuOpen: false };
		expect(send(resting, left).commands).toEqual([]);
		expect(brnMenuGraceLeftItem<Item>({ kind: 'none' }, 'a')).toEqual({
			grace: { kind: 'none' },
			commands: [],
			blocked: false,
		});
	});

	it('only ends the grace when the pointer rested on no item', () => {
		const resting = after(...browsing, started, { type: 'pointer-moved', point: INSIDE, item: null, focusable: false });
		const step = send(resting, { type: 'rest-elapsed', item: null });
		expect(step.commands).toEqual([]);
		expect(brnMenuGraceActive(step.state)).toBe(false);
	});

	it('ignores a rest for another item than the one the timer was started for', () => {
		const resting = after(...browsing, started, inside);
		expect(send(resting, { type: 'rest-elapsed', item: 'b' }).state).toBe(resting);
		expect(brnMenuGraceRested<Item>({ kind: 'none' }, 'a')).toBeNull();
	});

	it('tells the item once: a second rest for the same item finds no grace and commands nothing', () => {
		const rested = after(...browsing, started, inside, { type: 'rest-elapsed', item: 'a' });
		const again = send(rested, { type: 'rest-elapsed', item: 'a' });
		expect(again.state).toBe(rested);
		expect(again.commands).toEqual([]);
	});

	it('cancels a pending rest when the menu is destroyed', () => {
		expect(send(after(...browsing, started, inside), { type: 'destroyed' }).commands).toEqual([
			{ type: 'cancel-timer', timer: 'grace-rest' },
		]);
	});
});

describe('grace idle', () => {
	it('gives the submenu up when the idle wait ends', () => {
		const step = send(after(...browsing, started), { type: 'idle-elapsed' });
		expect(step.commands).toEqual([{ type: 'item-abandoned', item: 'c' }]);
		expect(brnMenuGraceActive(step.state)).toBe(false);
	});

	it('ends the grace and the idle wait when the pointer enters the submenu', () => {
		const step = send(after(...browsing, started), { type: 'submenu-pointer-entered', item: 'c' });
		expect(step.commands).toEqual([idleCancel]);
		expect(brnMenuGraceActive(step.state)).toBe(false);
		expect(send(step.state, { type: 'idle-elapsed' }).commands).toEqual([]);
	});

	it('keeps the grace when the pointer enters the submenu of another item than its trigger', () => {
		const idling = after(...browsing, started);
		const step = send(idling, { type: 'submenu-pointer-entered', item: 'b' });
		expect(step.commands).toEqual([]);
		expect(brnMenuGraceActive(step.state)).toBe(true);
		expect(send(step.state, { type: 'idle-elapsed' }).commands).toEqual([{ type: 'item-abandoned', item: 'c' }]);
	});

	it('holds no grace when the pointer leaves the trigger straight into the submenu', () => {
		const step = send(after(...browsing), { type: 'trigger-pointer-left', ...LEFT, toSubmenu: true });
		expect(step.commands).toEqual([]);
		expect(brnMenuGraceActive(step.state)).toBe(false);
	});

	it('ignores an idle wait that ends while the pointer rests on an item', () => {
		const resting = after(...browsing, started, inside);
		expect(send(resting, { type: 'idle-elapsed' }).state).toBe(resting);
		expect(brnMenuGraceIdled<Item>({ kind: 'none' })).toBeNull();
	});
});

describe('grace on the popup surface, off its items', () => {
	const moved = (point: { x: number; y: number }): TestEvent => ({ type: 'popup-pointer-moved', point, rows: ROWS });

	it('restarts the idle wait while the pointer is inside the polygon and clear of every row', () => {
		const step = send(after(...browsing, started), moved(INSIDE));
		expect(step.commands).toEqual([idleCancel, idleStart]);
		expect(step.result).toEqual({ pointer: 'free', key: BRN_FILTER_NO_KEY_RESULT });
	});

	it('holds the polygon without a timer while the pointer is beside a row', () => {
		const step = send(after(...browsing, started), moved(BESIDE_ROW));
		expect(step.commands).toEqual([idleCancel]);
		expect(brnMenuGraceActive(step.state)).toBe(true);
		expect(send(step.state, { type: 'idle-elapsed' }).commands).toEqual([]);
	});

	it('gives the submenu up at once when the pointer is outside the polygon and clear of every row', () => {
		const step = send(after(...browsing, started), moved(OUTSIDE));
		expect(step.commands).toEqual([idleCancel, { type: 'item-abandoned', item: 'c' }]);
		expect(brnMenuGraceActive(step.state)).toBe(false);
	});

	it('does nothing when no grace is held', () => {
		const step = send(after(...browsing), moved(OUTSIDE));
		expect(brnMenuGraceActive(step.state)).toBe(false);
		expect(step.commands).toEqual([]);
	});
});
