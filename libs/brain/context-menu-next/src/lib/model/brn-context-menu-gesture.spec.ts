import { brnMs } from '@spartan-ng/brain/core';
import {
	BRN_CONTEXT_MENU_IDLE,
	type BrnContextMenuGesture,
	type BrnContextMenuGestureCommand,
	type BrnContextMenuGestureContext,
	type BrnContextMenuGestureEvent,
	brnIsMacPlatform,
	nextBrnContextMenuGesture,
} from './brn-context-menu-gesture';

const MAC: BrnContextMenuGestureContext = { disabled: false, mac: true, open: true, longPress: brnMs(500) };
const CLOSED: BrnContextMenuGestureContext = { ...MAC, open: false };
const POINT = { x: 100, y: 100 };

const STATES: Record<BrnContextMenuGesture['kind'], BrnContextMenuGesture> = {
	idle: BRN_CONTEXT_MENU_IDLE,
	'key-opened': { kind: 'key-opened', at: 1000 },
	'touch-pending': { kind: 'touch-pending', point: POINT, at: 1000 },
	'right-pressed': { kind: 'right-pressed', point: POINT, at: 1000 },
};

const EVENTS: Record<BrnContextMenuGestureEvent['type'], BrnContextMenuGestureEvent> = {
	'context-menu': { type: 'context-menu', point: { x: 200, y: 150 }, at: 1200, source: 'pointer' },
	'menu-key': { type: 'menu-key', at: 1200 },
	'touch-start': { type: 'touch-start', point: { x: 50, y: 60 }, at: 1200, touches: 1 },
	'touch-move': { type: 'touch-move', point: { x: 104, y: 103 }, touches: 1 },
	'touch-end': { type: 'touch-end' },
	'long-press-elapsed': { type: 'long-press-elapsed', at: 1000 },
	'mouse-up': { type: 'mouse-up', point: { x: 110, y: 110 }, at: 1200, button: 2, over: 'item' },
	destroyed: { type: 'destroyed' },
};

type Outcome = readonly [kind: BrnContextMenuGesture['kind'], commands: readonly BrnContextMenuGestureCommand[]];

const RIGHT_PRESS: Outcome = [
	'right-pressed',
	[{ type: 'open-at-point', point: { x: 200, y: 150 }, size: 0, by: 'right-click' }],
];
const KEY_OPEN: Outcome = ['key-opened', [{ type: 'open-at-target' }]];
const TOUCH: Outcome = ['touch-pending', [{ type: 'start-long-press', at: 1200, ms: brnMs(500) }]];

const TABLE: Record<BrnContextMenuGesture['kind'], Record<BrnContextMenuGestureEvent['type'], Outcome>> = {
	idle: {
		'context-menu': RIGHT_PRESS,
		'menu-key': KEY_OPEN,
		'touch-start': TOUCH,
		'touch-move': ['idle', []],
		'touch-end': ['idle', []],
		'long-press-elapsed': ['idle', []],
		'mouse-up': ['idle', []],
		destroyed: ['idle', []],
	},
	'key-opened': {
		'context-menu': ['key-opened', []],
		'menu-key': KEY_OPEN,
		'touch-start': TOUCH,
		'touch-move': ['key-opened', []],
		'touch-end': ['key-opened', []],
		'long-press-elapsed': ['key-opened', []],
		'mouse-up': ['key-opened', []],
		destroyed: ['idle', []],
	},
	'touch-pending': {
		'context-menu': RIGHT_PRESS,
		'menu-key': KEY_OPEN,
		'touch-start': TOUCH,
		'touch-move': ['touch-pending', []],
		'touch-end': ['idle', []],
		'long-press-elapsed': ['idle', [{ type: 'open-at-point', point: POINT, size: 10, by: 'long-press' }]],
		'mouse-up': ['touch-pending', []],
		destroyed: ['idle', []],
	},
	'right-pressed': {
		'context-menu': RIGHT_PRESS,
		'menu-key': KEY_OPEN,
		'touch-start': TOUCH,
		'touch-move': ['right-pressed', []],
		'touch-end': ['right-pressed', []],
		'long-press-elapsed': ['right-pressed', []],
		'mouse-up': ['idle', [{ type: 'activate-item' }, { type: 'report-release', place: 'inside' }]],
		destroyed: ['idle', []],
	},
};

function step(state: BrnContextMenuGesture, event: BrnContextMenuGestureEvent, context = MAC) {
	return nextBrnContextMenuGesture(state, event, context);
}

const INSIDE: BrnContextMenuGestureCommand = { type: 'report-release', place: 'inside' };
const OUTSIDE: BrnContextMenuGestureCommand = { type: 'report-release', place: 'outside' };

describe('context menu gesture transition table', () => {
	for (const [kind, row] of Object.entries(TABLE)) {
		for (const [type, [next, commands]] of Object.entries(row)) {
			it(`${kind} × ${type} → ${next}`, () => {
				const result = step(
					STATES[kind as BrnContextMenuGesture['kind']],
					EVENTS[type as BrnContextMenuGestureEvent['type']],
				);
				expect(result.state.kind).toBe(next);
				expect(result.commands).toEqual(commands);
			});
		}
	}
});

const RELEASES_WHILE_CLOSED: Record<BrnContextMenuGesture['kind'], BrnContextMenuGesture['kind']> = {
	idle: 'idle',
	'key-opened': 'key-opened',
	'touch-pending': 'touch-pending',
	'right-pressed': 'idle',
};

describe('context menu gesture transition table, mouse-up while the menu is closed', () => {
	for (const [kind, next] of Object.entries(RELEASES_WHILE_CLOSED)) {
		for (const over of ['item', 'submenu-trigger', 'menu', 'outside'] as const) {
			it(`${kind} × mouse-up over ${over} → ${next}`, () => {
				const event: BrnContextMenuGestureEvent = {
					type: 'mouse-up',
					point: { x: 110, y: 110 },
					at: 2000,
					button: 2,
					over,
				};
				const result = step(STATES[kind as BrnContextMenuGesture['kind']], event, CLOSED);
				expect(result.state.kind).toBe(next);
				expect(result.commands).toEqual([]);
			});
		}
	}
});

describe('context menu gesture', () => {
	const pressed = STATES['right-pressed'];

	function release(over: 'item' | 'submenu-trigger' | 'menu' | 'outside', at: number, point = { x: 110, y: 110 }) {
		return { type: 'mouse-up', point, at, button: 2, over } as const;
	}

	it('ignores everything while disabled except the end of a gesture', () => {
		const disabled = { ...MAC, disabled: true, open: false };
		expect(step(BRN_CONTEXT_MENU_IDLE, EVENTS['context-menu'], disabled)).toEqual({
			state: BRN_CONTEXT_MENU_IDLE,
			commands: [],
		});
		expect(step(BRN_CONTEXT_MENU_IDLE, EVENTS['menu-key'], disabled).commands).toEqual([]);
		expect(step(BRN_CONTEXT_MENU_IDLE, EVENTS['touch-start'], disabled).state.kind).toBe('idle');
	});

	it('opens a context menu from the keyboard at its target, after the echo of the menu key', () => {
		const keyboard: BrnContextMenuGestureEvent = { type: 'context-menu', point: POINT, at: 1200, source: 'keyboard' };
		expect(step(BRN_CONTEXT_MENU_IDLE, keyboard).commands).toEqual([{ type: 'open-at-target' }]);
		const late: BrnContextMenuGestureEvent = { type: 'context-menu', point: POINT, at: 1500, source: 'pointer' };
		expect(step(STATES['key-opened'], late).state.kind).toBe('right-pressed');
	});

	it('changes nothing for a right click that comes from inside its own menu, in every state', () => {
		const inMenu: BrnContextMenuGestureEvent = { type: 'context-menu', point: POINT, at: 1200, source: 'menu' };
		for (const state of Object.values(STATES)) {
			expect(step(state, inMenu)).toEqual({ state, commands: [] });
		}
	});

	it('drops a pending long press on a second finger or a large move, and ignores a stale timer', () => {
		const pending = STATES['touch-pending'];
		expect(step(pending, { type: 'touch-move', point: POINT, touches: 2 }).state.kind).toBe('idle');
		expect(step(pending, { type: 'touch-move', point: { x: 111, y: 100 }, touches: 1 }).state.kind).toBe('idle');
		expect(step(pending, { type: 'long-press-elapsed', at: 999 })).toEqual({ state: pending, commands: [] });
		expect(step(BRN_CONTEXT_MENU_IDLE, { type: 'touch-start', point: POINT, at: 1200, touches: 2 }).commands).toEqual(
			[],
		);
	});

	it('selects the item under the release only on macOS, with the right button, away from the origin', () => {
		expect(step(pressed, release('item', 1010)).commands).toEqual([{ type: 'activate-item' }, INSIDE]);
		expect(step(pressed, release('item', 1010), { ...MAC, mac: false }).commands).toEqual([INSIDE]);
		expect(step(pressed, { ...release('item', 1010), button: 0 }).commands).toEqual([INSIDE]);
		expect(step(pressed, release('item', 1010, { x: 101, y: 99 })).commands).toEqual([INSIDE]);
		expect(step(pressed, release('item', 1010, { x: 102, y: 100 })).commands).toEqual([
			{ type: 'activate-item' },
			INSIDE,
		]);
		expect(step(pressed, release('submenu-trigger', 1010)).commands).toEqual([INSIDE]);
	});

	it('reports where the release landed to the popover, which decides the close, and ends the gesture either way', () => {
		expect(step(pressed, release('outside', 1499))).toEqual({ state: BRN_CONTEXT_MENU_IDLE, commands: [OUTSIDE] });
		expect(step(pressed, release('outside', 1500))).toEqual({ state: BRN_CONTEXT_MENU_IDLE, commands: [OUTSIDE] });
		expect(step(pressed, release('menu', 2000))).toEqual({ state: BRN_CONTEXT_MENU_IDLE, commands: [INSIDE] });
	});

	it('recognises macOS platform names', () => {
		expect(brnIsMacPlatform('macOS')).toBe(true);
		expect(brnIsMacPlatform('MacIntel')).toBe(true);
		expect(brnIsMacPlatform('Linux x86_64')).toBe(false);
		expect(brnIsMacPlatform('Win32')).toBe(false);
	});
});
