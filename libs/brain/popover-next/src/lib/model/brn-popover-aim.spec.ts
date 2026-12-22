import { type BrnPoint, type BrnSide, brnMs } from '@spartan-ng/brain/core';
import { type BrnAimBox, type BrnAimSample, brnAimZone } from './brn-popover-aim';
import { brnDefaultContext } from './brn-popover-context';
import {
	type BrnPopoverContext,
	type BrnPopoverEvent,
	type BrnPopoverState,
	type BrnPopoverStep,
	toBrnTriggerId,
} from './brn-popover-model';
import { initialBrnPopoverState, nextBrnPopoverState } from './brn-popover-transition';

function box(left: number, top: number, width: number, height: number): BrnAimBox {
	return { left, top, right: left + width, bottom: top + height };
}

const point = (x: number, y: number): BrnPoint => ({ x, y });

const reference = box(0, 0, 100, 100);

const placements = {
	top: { popup: box(0, -120, 100, 100), leave: point(50, 0), trough: point(50, -10), outside: point(50, 150) },
	bottom: { popup: box(0, 120, 100, 100), leave: point(50, 100), trough: point(50, 110), outside: point(50, -50) },
	left: { popup: box(-120, 0, 100, 100), leave: point(0, 50), trough: point(-10, 50), outside: point(150, 50) },
	right: { popup: box(120, 0, 100, 100), leave: point(100, 50), trough: point(110, 50), outside: point(-50, 50) },
} as const;

describe("brnAimZone, Base UI's safePolygon shape", () => {
	it.each(Object.keys(placements) as (keyof typeof placements)[])(
		'keeps the trough between trigger and popup safe on %s placement',
		(side) => {
			const { popup, leave, trough } = placements[side];
			expect(brnAimZone(reference, popup, leave, trough)).toBe('trough');
		},
	);

	it.each(Object.keys(placements) as (keyof typeof placements)[])(
		'puts a point away from the corridor outside on %s placement',
		(side) => {
			const { popup, leave, outside } = placements[side];
			expect(brnAimZone(reference, popup, leave, outside)).toBe('outside');
		},
	);

	it.each([
		{
			name: 'right',
			trigger: box(0, 0, 100, 30),
			popup: box(120, 0, 100, 200),
			leave: point(100, 15),
			inside: point(110, 100),
			outside: point(110, 115),
		},
		{
			name: 'bottom',
			trigger: box(0, 0, 30, 100),
			popup: box(0, 120, 200, 100),
			leave: point(15, 100),
			inside: point(100, 110),
			outside: point(115, 110),
		},
	])(
		'keeps the diagonal triangle and leaves just outside it on $name placement',
		({ trigger, popup, leave, inside, outside }) => {
			expect(brnAimZone(trigger, popup, leave, inside)).toBe('triangle');
			expect(brnAimZone(trigger, popup, leave, outside)).toBe('outside');
		},
	);

	it('treats every point as outside once the pointer left the trigger on the side away from the popup', () => {
		const { popup, trough } = placements.bottom;
		expect(brnAimZone(reference, popup, point(50, 0), trough)).toBe('outside');
	});
});

describe('brnAimZone on the cases of the convex corridor it replaced', () => {
	const trigger = box(100, 100, 40, 20);
	const popup = box(20, 140, 200, 80);
	const leave = point(120, 120);

	it('holds on the way between trigger and popup: the trough below the trigger and the triangle beside it', () => {
		expect(brnAimZone(trigger, popup, leave, point(120, 130))).toBe('trough');
		expect(brnAimZone(trigger, popup, leave, point(80, 135))).toBe('triangle');
	});

	it('does not hold in the empty corners of the box around both, nor outside it', () => {
		expect(brnAimZone(trigger, popup, leave, point(25, 105))).toBe('outside');
		expect(brnAimZone(trigger, popup, leave, point(215, 105))).toBe('outside');
		expect(brnAimZone(trigger, popup, leave, point(120, 90))).toBe('outside');
		expect(brnAimZone(trigger, popup, leave, point(120, 230))).toBe('outside');
	});

	it('holds along a popup placed beside the trigger', () => {
		const beside = box(160, 60, 100, 100);
		expect(brnAimZone(trigger, beside, point(140, 110), point(150, 110))).toBe('trough');
		expect(brnAimZone(trigger, beside, point(140, 110), point(150, 65))).toBe('outside');
	});
});

const T1 = toBrnTriggerId('t1');
const context = brnDefaultContext(false);

function run(events: BrnPopoverEvent[], given = context): { state: BrnPopoverState; steps: BrnPopoverStep[] } {
	let state = initialBrnPopoverState(false, given);
	const steps: BrnPopoverStep[] = [];
	for (const event of events) {
		const step = nextBrnPopoverState(state, event, given);
		steps.push(step);
		state = step.state;
	}
	return { state, steps };
}

const opened: BrnPopoverEvent[] = [
	{ type: 'hover-enter', trigger: T1, delay: 0, via: 'hover', warm: false },
	{ type: 'timer-elapsed', timer: 'hover-open', trigger: T1 },
	{
		type: 'hover-cross',
		closeDelay: brnMs(30),
		from: { kind: 'trigger', trigger: T1 },
		exit: point(50, 100),
	},
];
const seen = (x: number, y: number, at: number): BrnAimSample => ({ kind: 'seen', x, y, at });
const aim = (zone: 'trough' | 'triangle', sample: BrnAimSample, side: BrnSide = 'bottom'): BrnPopoverEvent => ({
	type: 'hover-aim',
	zone,
	side,
	sample,
});
const intent: BrnPopoverEvent = { type: 'timer-elapsed', timer: 'hover-intent', trigger: null };
const startIntent = { type: 'start-timer', timer: 'hover-intent', ms: 40, trigger: null };
const cancelIntent = { type: 'cancel-timer', timer: 'hover-intent' };
const startClose = { type: 'start-timer', timer: 'hover-close', ms: 30, trigger: null };

describe('BrnPopover model, the safe polygon timing while the pointer crosses to the popup', () => {
	it('stays open with no timer while the pointer rests in the trough', () => {
		const { state, steps } = run([...opened, aim('trough', seen(50, 110, 10))]);
		expect(state).toMatchObject({ kind: 'open', mode: { phase: 'crossing', aim: 'trough' } });
		expect(steps.at(-1)?.commands).toEqual([]);
	});

	it('starts the 40 ms intent wait on each move in the triangle, and starts the close delay when it ends', () => {
		const moves = run([...opened, aim('triangle', seen(60, 105, 10)), aim('triangle', seen(80, 110, 20))]);
		expect(moves.steps.at(-1)?.commands).toEqual([startIntent]);
		expect(moves.state).toMatchObject({ mode: { phase: 'crossing', aim: 'triangle', last: seen(80, 110, 20) } });
		const rested = run([...opened, aim('triangle', seen(60, 105, 10)), intent]);
		expect(rested.state).toMatchObject({ kind: 'open', mode: { phase: 'leaving', endReason: 'trigger-hover' } });
		expect(rested.steps.at(-1)?.commands).toContainEqual(startClose);
		expect(rested.steps.at(-1)?.commands).toContainEqual({ type: 'stop-hover-exit-tracking' });
	});

	it('cancels the intent wait when the pointer comes back into the trough, so a late timer does nothing', () => {
		const { state, steps } = run([...opened, aim('triangle', seen(60, 105, 10)), aim('trough', seen(50, 110, 20))]);
		expect(steps.at(-1)?.commands).toEqual([cancelIntent]);
		expect(nextBrnPopoverState(state, intent, context).state).toEqual(state);
	});

	it('leaves at once when the pointer moves too slowly in the triangle', () => {
		const { state, steps } = run([...opened, aim('triangle', seen(60, 105, 10)), aim('triangle', seen(61, 105, 110))]);
		expect(state).toMatchObject({ kind: 'open', mode: { phase: 'leaving' } });
		expect(steps.at(-1)?.commands).toContainEqual(startClose);
		expect(steps.at(-1)?.commands).toContainEqual(cancelIntent);
	});

	it('does not judge the speed from the point where the pointer left the trigger', () => {
		const { state } = run([...opened, aim('triangle', { kind: 'unseen' }), aim('triangle', seen(60, 105, 5000))]);
		expect(state).toMatchObject({ mode: { phase: 'crossing', aim: 'triangle' } });
	});

	it('ignores aim reports on a pinned popup and on a popup that is not crossing', () => {
		const pinned = run([
			{ type: 'trigger-press', trigger: T1, input: 'mouse', action: 'activate', release: 'consumed' },
		]).state;
		expect(nextBrnPopoverState(pinned, aim('triangle', seen(1, 1, 1)), context).state).toEqual(pinned);
		const hovering = run(opened.slice(0, 2)).state;
		expect(nextBrnPopoverState(hovering, aim('triangle', seen(1, 1, 1)), context)).toEqual({
			state: hovering,
			commands: [],
			request: null,
		});
	});
});

describe('BrnPopover model, the pointer turning back on its way to the popup', () => {
	const closes: BrnPopoverContext = { ...context, pointerReversal: 'closes' };
	const from = (origin: BrnPopoverEvent[], ...then: BrnPopoverEvent[]) => run([...origin, ...then], closes);
	const ahead = aim('trough', seen(50, 115, 10));

	it.each(['trough', 'triangle'] as const)('starts the close delay in the %s when the behavior asks for it', (zone) => {
		const { state, steps } = from(opened, ahead, aim(zone, seen(50, 112, 20)));
		expect(state).toMatchObject({ kind: 'open', mode: { phase: 'leaving', endReason: 'trigger-hover' } });
		expect(steps.at(-1)?.commands).toContainEqual(startClose);
		expect(steps.at(-1)?.commands).toContainEqual({ type: 'stop-hover-exit-tracking' });
	});

	it('stays open for a turn of two pixels, for a move across, and for a move on', () => {
		for (const next of [seen(50, 113, 20), seen(70, 115, 20), seen(50, 119, 20)]) {
			expect(from(opened, ahead, aim('trough', next)).state).toMatchObject({ mode: { phase: 'crossing' } });
		}
	});

	it('measures from the last point on the path, not from the one furthest along', () => {
		const slowly = [seen(50, 113, 20), seen(50, 111, 30), seen(50, 109, 40)].map((sample) => aim('trough', sample));
		expect(from(opened, ahead, ...slowly).state).toMatchObject({ mode: { phase: 'crossing' } });
	});

	it('stays open by default', () => {
		expect(run([...opened, ahead, aim('trough', seen(50, 102, 20))]).state).toMatchObject({
			mode: { phase: 'crossing' },
		});
	});

	it('judges by the side the popup is on now, when it moved to the other side of the trigger meanwhile', () => {
		const up = from(opened, ahead, aim('trough', seen(50, 100, 20), 'top'));
		expect(up.state).toMatchObject({ mode: { phase: 'crossing' } });
		const down = from(opened, ahead, aim('trough', seen(50, 130, 20), 'top'));
		expect(down.state).toMatchObject({ mode: { phase: 'leaving' } });
	});
});
