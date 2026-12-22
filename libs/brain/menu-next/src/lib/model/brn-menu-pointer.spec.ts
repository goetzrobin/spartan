import { BRN_FILTER_NO_KEY_RESULT } from '@spartan-ng/brain/core/pure';
import { describe, expect, it } from 'vitest';
import { after, context, ENTRIES, INSIDE, type TestEvent } from './brn-menu-table-fixture.test';
import { nextBrnMenuState } from './brn-menu-update';

const browsing: TestEvent[] = [
	...['a', 'b', 'c'].map((item): TestEvent => ({ type: 'item-registered', item })),
	{ type: 'opening', highlight: 'first' },
	{ type: 'rendered', open: true, focus: 'outside', entries: ENTRIES },
	{ type: 'item-focused', item: 'a' },
];
const moveTo = (item: string, point = INSIDE): TestEvent => ({ type: 'pointer-moved', point, item, focusable: true });

describe('the point a menu holds for the pointer', () => {
	it('ignores a move to the point the pointer rests on [menu-605]', () => {
		const rested = after(
			...browsing,
			moveTo('b'),
			{ type: 'item-focused', item: 'b' },
			{ type: 'item-focused', item: 'c' },
		);
		const step = nextBrnMenuState(rested, moveTo('b'), context);
		expect(step).toEqual({ state: rested, commands: [], result: { pointer: 'free', key: BRN_FILTER_NO_KEY_RESULT } });
	});

	it('takes the first move with no point held, wherever it is [old-menu-9]', () => {
		const deferred = after(...browsing, { type: 'pointer-entered', point: INSIDE, item: 'b', hover: 'delayed' });
		const step = nextBrnMenuState(deferred, moveTo('b'), context);
		expect(step.commands).toContainEqual({ type: 'item-rested', item: 'b' });
		expect(step.result.pointer).toBe('focus');
		expect(step.state).toMatchObject({ pointer: INSIDE });
	});

	it('takes a move to another point', () => {
		const moved = after(...browsing, moveTo('b'));
		const next = nextBrnMenuState(moved, moveTo('c', { x: INSIDE.x, y: INSIDE.y + 1 }), context);
		expect(next.result.pointer).toBe('focus');
	});

	it('records a move over the popup surface', () => {
		const surface: TestEvent = { type: 'popup-pointer-moved', point: { x: 1, y: 2 }, rows: [] };
		expect(after(...browsing, surface)).toMatchObject({ pointer: { x: 1, y: 2 } });
	});

	it('forgets the point when the menu closes or opens again', () => {
		const moved = after(...browsing, moveTo('b'));
		const closed = nextBrnMenuState(moved, { type: 'closed' }, context).state;
		expect(closed).toMatchObject({ pointer: null });
		const reopened = nextBrnMenuState(moved, { type: 'opening', highlight: 'none' }, context).state;
		expect(reopened).toMatchObject({ pointer: null });
	});
});
