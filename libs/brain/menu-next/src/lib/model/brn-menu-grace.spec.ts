import { brnMs } from '@spartan-ng/brain/core';
import { describe, expect, it } from 'vitest';
import { brnMenuGracePointer, brnMenuGraceRested, brnMenuGraceStarted } from './brn-menu-grace';
import { type BrnMenuGrace, brnMenuGraceActive } from './brn-menu-model';
import { nextBrnMenuState } from './brn-menu-steps';
import {
	after,
	context,
	ENTRIES,
	EXIT,
	INSIDE,
	type Item,
	OUTSIDE,
	SUBMENU_BOX,
	type TestEvent,
	type TestState,
	TRIGGER_BOX,
} from './brn-menu-table-fixture.test';

const browsing: TestEvent[] = [
	...['a', 'b', 'c'].map((item): TestEvent => ({ type: 'item-registered', item })),
	{ type: 'opening', highlight: 'none', direction: null },
	{ type: 'rendered', open: true, entries: ENTRIES },
	{ type: 'item-focused', item: 'c' },
];
const started: TestEvent = { type: 'trigger-pointer-left', exit: EXIT, from: TRIGGER_BOX, to: SUBMENU_BOX };
const inside: TestEvent = { type: 'pointer-moved', point: INSIDE, item: 'a' };
const send = (state: TestState, event: TestEvent) => nextBrnMenuState(state, event, context);
const REST = brnMs(100);

describe('grace start', () => {
	it('arms a polygon from the exit point toward the submenu', () => {
		const step = brnMenuGraceStarted<Item>({ kind: 'none' }, EXIT, TRIGGER_BOX, SUBMENU_BOX);
		expect(step.grace.kind).toBe('armed');
		expect(step.commands).toEqual([]);
		expect(brnMenuGraceActive(after(...browsing, started))).toBe(true);
	});

	it('arms nothing when the submenu has no popup to aim at', () => {
		expect(brnMenuGraceStarted<Item>({ kind: 'none' }, EXIT, TRIGGER_BOX, null).grace).toEqual({ kind: 'none' });
	});

	it('cancels a pending rest when a new grace starts', () => {
		const step = send(after(...browsing, started, inside), started);
		expect(step.commands).toEqual([{ type: 'cancel-timer', timer: 'grace-rest' }]);
	});

	it('does not start before the menu has rendered', () => {
		expect(brnMenuGraceActive(after(...browsing.slice(0, 4), started))).toBe(false);
	});
});

describe('grace inside', () => {
	it('blocks the pointer and starts the rest timer for the item under it', () => {
		const step = send(after(...browsing, started), inside);
		expect(step.result).toEqual({ blocked: true });
		expect(step.commands).toEqual([{ type: 'start-timer', timer: 'grace-rest', ms: REST, item: 'a' }]);
	});

	it('restarts the rest timer on every move inside, for the new item', () => {
		const step = send(after(...browsing, started, inside), { type: 'pointer-moved', point: INSIDE, item: null });
		expect(step.result).toEqual({ blocked: true });
		expect(step.commands).toEqual([
			{ type: 'cancel-timer', timer: 'grace-rest' },
			{ type: 'start-timer', timer: 'grace-rest', ms: REST, item: null },
		]);
	});

	it('takes the rest duration from the context', () => {
		const armed: BrnMenuGrace<Item> = brnMenuGraceStarted<Item>({ kind: 'none' }, EXIT, TRIGGER_BOX, SUBMENU_BOX).grace;
		expect(brnMenuGracePointer(armed, INSIDE, 'a', brnMs(250)).commands).toEqual([
			{ type: 'start-timer', timer: 'grace-rest', ms: brnMs(250), item: 'a' },
		]);
	});
});

describe('grace outside', () => {
	it('ends the grace and lets the pointer through', () => {
		const step = send(after(...browsing, started), { type: 'pointer-moved', point: OUTSIDE, item: 'a' });
		expect(step.result).toEqual({ blocked: false });
		expect(brnMenuGraceActive(step.state)).toBe(false);
	});

	it('cancels a pending rest when the pointer leaves the polygon', () => {
		const step = send(after(...browsing, started, inside), { type: 'pointer-moved', point: OUTSIDE, item: 'a' });
		expect(step.commands).toEqual([{ type: 'cancel-timer', timer: 'grace-rest' }]);
	});

	it('lets every move through when no grace is armed', () => {
		expect(send(after(...browsing), inside).result).toEqual({ blocked: false });
	});

	it.each(['popup-pointer-left', 'popup-unmounted'] as const)('ends on %s and cancels a pending rest', (type) => {
		const step = send(after(...browsing, started, inside), { type });
		expect(brnMenuGraceActive(step.state)).toBe(false);
		expect(step.commands).toEqual([{ type: 'cancel-timer', timer: 'grace-rest' }]);
	});

	it('blocks a pointer that enters an item inside the polygon and starts the rest for it', () => {
		const step = send(after(...browsing, started), { type: 'pointer-entered', point: INSIDE, item: 'a' });
		expect(step.result).toEqual({ blocked: true });
		expect(step.commands).toEqual([{ type: 'start-timer', timer: 'grace-rest', ms: 100, item: 'a' }]);
	});
});

describe('grace rest', () => {
	it('focuses the hovered item without scrolling and tells it the pointer rested on it', () => {
		const step = send(after(...browsing, started, inside), { type: 'rest-elapsed', item: 'a', hovered: true });
		expect(step.commands).toEqual([
			{ type: 'focus-item', item: 'a', scroll: 'none' },
			{ type: 'item-rested', item: 'a' },
		]);
		expect(brnMenuGraceActive(step.state)).toBe(false);
	});

	it('only ends the grace when the item is no longer hovered', () => {
		const step = send(after(...browsing, started, inside), { type: 'rest-elapsed', item: 'a', hovered: false });
		expect(step.commands).toEqual([]);
		expect(brnMenuGraceActive(step.state)).toBe(false);
	});

	it('only ends the grace when the pointer rested on no item', () => {
		const resting = after(...browsing, started, { type: 'pointer-moved', point: INSIDE, item: null });
		const step = send(resting, { type: 'rest-elapsed', item: null, hovered: true });
		expect(step.commands).toEqual([]);
		expect(brnMenuGraceActive(step.state)).toBe(false);
	});

	it('ignores a rest for another item than the one the timer was started for', () => {
		const resting = after(...browsing, started, inside);
		expect(send(resting, { type: 'rest-elapsed', item: 'b', hovered: true }).state).toBe(resting);
		expect(brnMenuGraceRested<Item>({ kind: 'none' }, 'a', true)).toBeNull();
	});

	it('tells the item once: a second rest for the same item finds no grace and commands nothing', () => {
		const rested = after(...browsing, started, inside, { type: 'rest-elapsed', item: 'a', hovered: true });
		const again = send(rested, { type: 'rest-elapsed', item: 'a', hovered: true });
		expect(again.state).toBe(rested);
		expect(again.commands).toEqual([]);
	});

	it('cancels a pending rest when the menu is destroyed', () => {
		expect(send(after(...browsing, started, inside), { type: 'destroyed' }).commands).toEqual([
			{ type: 'cancel-timer', timer: 'grace-rest' },
		]);
	});
});
