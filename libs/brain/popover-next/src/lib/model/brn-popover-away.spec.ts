import { brnMs } from '@spartan-ng/brain/core/pure';
import { brnNestedClosedBy, brnOuterWaits } from './brn-popover-away';
import { brnDefaultContext } from './brn-popover-context';
import type { BrnPopoverContext, BrnPopoverEvent, BrnPopoverState, BrnPopoverStep } from './brn-popover-model';
import { toBrnTriggerId } from './brn-popover-model';
import { initialBrnPopoverState, nextBrnPopoverState } from './brn-popover-transition';

const T1 = toBrnTriggerId('t1');
const T2 = toBrnTriggerId('t2');

const alone: BrnPopoverContext = { ...brnDefaultContext(false), programPinReleasedBy: 'any-leave' };
const withNested: BrnPopoverContext = { ...alone, nestedOpen: ['inner'] };

type Seen = readonly [BrnPopoverEvent, BrnPopoverContext];

const enter = (trigger = T1): BrnPopoverEvent => ({
	type: 'hover-enter',
	trigger,
	delay: 300,
	via: 'hover',
	warm: false,
});
const opened: Seen[] = [
	[enter(), alone],
	[{ type: 'timer-elapsed', timer: 'hover-open', trigger: T1 }, alone],
];
const byCode: Seen[] = [[{ type: 'program-open', trigger: T1 }, alone]];
const nested: BrnPopoverEvent = { type: 'hover-nested', from: { kind: 'popup' } };
const comesBack: BrnPopoverEvent = { type: 'hover-nested', from: { kind: 'page' } };
const leave: BrnPopoverEvent = { type: 'hover-leave', closeDelay: brnMs(40), from: { kind: 'popup' }, via: 'hover' };
const focusLeft: BrnPopoverEvent = {
	type: 'hover-leave',
	closeDelay: brnMs(40),
	from: { kind: 'trigger', trigger: T1 },
	via: 'focus',
	to: { kind: 'elsewhere' },
};
const cross: BrnPopoverEvent = {
	type: 'hover-cross',
	closeDelay: brnMs(40),
	from: { kind: 'trigger', trigger: T1 },
	exit: { x: 0, y: 0 },
};
const closeTimer: BrnPopoverEvent = { type: 'timer-elapsed', timer: 'hover-close', trigger: null };
const intentTimer: BrnPopoverEvent = { type: 'timer-elapsed', timer: 'hover-intent', trigger: null };
const closedBy = (by: 'pointer' | 'other', nested = 'inner'): BrnPopoverEvent => ({
	type: 'nested-closed',
	nested,
	by,
});
const aim = (x: number, y: number, at: number): BrnPopoverEvent => ({
	type: 'hover-aim',
	zone: 'triangle',
	side: 'bottom',
	sample: { kind: 'seen', x, y, at },
});

const away = { kind: 'open', mode: { kind: 'hovering', phase: 'away', returnsTo: 'following' } };
const awayFromPin = { kind: 'open', mode: { kind: 'hovering', phase: 'away', returnsTo: 'pinned-by-program' } };
const startsClose = expect.objectContaining({ type: 'start-timer', timer: 'hover-close' });

function run(...events: Seen[]): { state: BrnPopoverState; steps: BrnPopoverStep[]; last: BrnPopoverStep } {
	let last: BrnPopoverStep = { state: initialBrnPopoverState(false, alone), commands: [], request: null };
	const steps: BrnPopoverStep[] = [];
	for (const [event, context] of events) {
		last = nextBrnPopoverState(last.state, event, context);
		steps.push(last);
	}
	return { state: last.state, steps, last };
}

describe('BrnPopover model, the pointer away while an overlay inside is open', () => {
	it('waits for the inner overlay instead of starting its own close delay', () => {
		const { last } = run(...opened, [nested, withNested], [leave, withNested]);
		expect(last.state).toMatchObject(away);
		expect(last.commands).not.toContainEqual(startsClose);
		expect(last.commands).toContainEqual({ type: 'track-nested-return' });
	});

	it('starts its close delay when nothing inside is open', () => {
		const { last } = run(...opened, [nested, alone], [leave, alone]);
		expect(last.state).toMatchObject({ mode: { phase: 'leaving', returnsTo: 'nested' } });
		expect(last.commands).toContainEqual(startsClose);
	});

	it('closes without a further delay once the pointer has closed the inner overlay', () => {
		const { steps, state } = run(
			...opened,
			[nested, withNested],
			[leave, withNested],
			[closedBy('pointer'), alone],
			[closeTimer, alone],
		);
		expect(steps[4]?.commands).toContainEqual(expect.objectContaining({ timer: 'hover-close', ms: brnMs(0) }));
		expect(state).toMatchObject({ kind: 'closing', reason: 'trigger-hover' });
	});

	it('waits for every overlay that was open inside, and for no other one', () => {
		const two = { ...alone, nestedOpen: ['inner', 'second'] };
		const waiting: Seen[] = [...opened, [nested, two], [leave, two]];
		expect(run(...waiting, [closedBy('pointer', 'elsewhere'), alone]).last).toMatchObject({
			state: { mode: { until: { kind: 'nested-closed', nested: ['inner', 'second'] } } },
			commands: [],
			request: null,
		});
		expect(run(...waiting, [closedBy('pointer'), alone]).last).toMatchObject({
			state: { mode: { until: { kind: 'nested-closed', nested: ['second'] } } },
			commands: [],
		});
		const { last } = run(...waiting, [closedBy('pointer'), alone], [closedBy('pointer', 'second'), alone]);
		expect(last.commands).toContainEqual(startsClose);
	});

	it('goes on waiting for an overlay that stops counting while it stays open', () => {
		const { last } = run(...opened, [nested, withNested], [leave, withNested], [leave, alone]);
		expect(last.state).toMatchObject({ mode: { until: { kind: 'nested-closed', nested: ['inner'] } } });
	});

	it('stays open when the inner overlay closed for another reason, until the pointer moves outside', () => {
		const events: Seen[] = [...opened, [nested, withNested], [leave, withNested], [closedBy('other'), alone]];
		const { last } = run(...events);
		expect(last.state).toMatchObject({ ...away, mode: { ...away.mode, until: { kind: 'pointer-moved' } } });
		expect(last.commands).toEqual([{ type: 'track-nested-exit', from: { kind: 'page' } }]);
		expect(run(...events, [leave, alone], [closeTimer, alone]).state.kind).toBe('closing');
	});

	it('follows the pointer again when it comes back to the inner overlay or to the popup', () => {
		const left: Seen[] = [...opened, [nested, withNested], [leave, withNested]];
		expect(run(...left, [comesBack, withNested]).state).toMatchObject({ mode: { phase: 'nested' } });
		expect(run(...left, [enter(), withNested]).state).toMatchObject({ mode: { phase: 'impatient' } });
	});

	it('does not wait when focus leaves the trigger, also while it already waits', () => {
		expect(run(...opened, [focusLeft, withNested]).last.commands).toContainEqual(startsClose);
		const { last } = run(...opened, [nested, withNested], [leave, withNested], [focusLeft, withNested]);
		expect(last.state).toMatchObject({ mode: { phase: 'leaving', returnsTo: 'following' } });
		expect(last.commands).toContainEqual(startsClose);
	});

	it('closes on Escape while it waits', () => {
		const { state } = run(...opened, [nested, withNested], [leave, withNested], [{ type: 'escape-key' }, withNested]);
		expect(state).toMatchObject({ kind: 'closing', reason: 'escape-key' });
	});

	it('ignores an inner overlay that closes while the pointer is still here', () => {
		const { last } = run(...opened, [nested, withNested], [closedBy('pointer'), alone]);
		expect(last).toMatchObject({ state: { mode: { phase: 'nested' } }, commands: [], request: null });
	});

	it.each([
		[
			'is too slow',
			[
				[aim(1, 1, 0), withNested],
				[aim(1, 1, 1000), withNested],
			],
		],
		[
			'rests in the triangle',
			[
				[aim(1, 1, 0), withNested],
				[intentTimer, withNested],
			],
		],
		[
			'turns back',
			[
				[aim(0, 20, 0), { ...withNested, pointerReversal: 'closes' }],
				[aim(0, 1, 10), { ...withNested, pointerReversal: 'closes' }],
			],
		],
	] satisfies [string, Seen[]][])('waits too when the pointer on its way to the popup %s', (_, moves) => {
		expect(run(...opened, [cross, withNested], ...moves).state).toMatchObject(away);
	});
});

describe('BrnPopover model, a popup opened by code while an overlay inside is open', () => {
	const left: Seen[] = [...byCode, [leave, withNested]];

	it('waits for the inner overlay and is pinned again when the pointer comes back', () => {
		const { last } = run(...left);
		expect(last.state).toMatchObject(awayFromPin);
		expect(last.commands).not.toContainEqual(startsClose);
		const back = { kind: 'open', mode: { kind: 'pinned', since: 'program' } };
		expect(run(...left, [comesBack, withNested]).state).toMatchObject(back);
		expect(run(...left, [enter(), withNested]).state).toMatchObject(back);
	});

	it('closes once the pointer has closed the inner overlay', () => {
		expect(run(...left, [closedBy('pointer'), alone], [closeTimer, alone]).state.kind).toBe('closing');
	});

	it('locks the page again only when the pointer comes back, not when something else closes the inner overlay', () => {
		const modal = { ...alone, modal: true };
		const events: Seen[] = [
			[{ type: 'program-open', trigger: T1 }, modal],
			[leave, { ...modal, nestedOpen: ['inner'] }],
			[closedBy('other'), modal],
		];
		const { last } = run(...events);
		expect(last.state).toMatchObject({ mode: { phase: 'away', until: { kind: 'pointer-moved' } } });
		expect(last.commands).toEqual([{ type: 'track-nested-exit', from: { kind: 'page' } }]);
		const back = run(...events, [enter(), modal]).last;
		expect(back.state).toMatchObject({ mode: { kind: 'pinned', since: 'program' } });
		expect(back.commands).toContainEqual(expect.objectContaining({ type: 'show-backdrop' }));
	});

	it('is released with its close delay when nothing inside is open', () => {
		const { last } = run(...byCode, [leave, alone]);
		expect(last.state).toMatchObject({ mode: { phase: 'leaving', returnsTo: 'pinned-by-program' } });
		expect(last.commands).toContainEqual(startsClose);
	});

	it('closes on the next move outside after Escape closed the inner overlay, when the pointer had left its trigger', () => {
		const ownerLeave: BrnPopoverContext = { ...alone, programPinReleasedBy: 'owner-leave' };
		const leaveTrigger: BrnPopoverEvent = {
			type: 'hover-leave',
			closeDelay: brnMs(40),
			from: { kind: 'trigger', trigger: T1 },
			via: 'hover',
		};
		const waiting: Seen[] = [...byCode, [leaveTrigger, { ...ownerLeave, nestedOpen: ['inner'] }]];
		expect(run(...waiting).state).toMatchObject(awayFromPin);
		const { state } = run(
			...waiting,
			[closedBy('other'), ownerLeave],
			[leaveTrigger, ownerLeave],
			[closeTimer, ownerLeave],
		);
		expect(state.kind).toBe('closing');
	});

	it('stays pinned once the pointer has come back to the inner overlay, as when it comes back to the popup', () => {
		const ownerLeave: BrnPopoverContext = { ...alone, programPinReleasedBy: 'owner-leave' };
		const leaveTrigger: BrnPopoverEvent = {
			type: 'hover-leave',
			closeDelay: brnMs(40),
			from: { kind: 'trigger', trigger: T1 },
			via: 'hover',
		};
		const waits = { ...ownerLeave, nestedOpen: ['inner'] };
		const pin = { kind: 'open', mode: { kind: 'pinned', since: 'program' } };
		expect(run(...byCode, [leaveTrigger, waits], [comesBack, waits], [leave, waits]).state).toMatchObject(pin);
		expect(run(...byCode, [leaveTrigger, ownerLeave], [enter(), ownerLeave], [leave, ownerLeave]).state).toMatchObject(
			pin,
		);
	});

	it('moves to another trigger at once, as it does while it leaves', () => {
		const waiting = run(...left, [enter(T2), withNested]).last;
		const leaving = run(...byCode, [leave, alone], [enter(T2), alone]).last;
		expect(waiting.state).toEqual(leaving.state);
		expect(waiting.commands).toContainEqual({ type: 'start-positioning', anchor: T2 });
	});
});

describe('BrnPopover model, whether the overlay around it waits', () => {
	const root = { child: false, hover: 'waited-for' } as const;
	const hovered = run(...opened).state;
	const left = run(...opened, [leave, alone]).state;

	it('is waited for once the pointer that opened it has left it, until it closes', () => {
		expect(brnOuterWaits(run(...opened, [leave, alone]).state, root)).toBe(true);
		expect(brnOuterWaits(run(...opened, [cross, alone]).state, root)).toBe(true);
		expect(brnOuterWaits(run(...opened, [nested, alone]).state, root)).toBe(true);
		expect(brnOuterWaits(run(...opened, [nested, withNested], [leave, withNested]).state, root)).toBe(true);
	});

	it('is not waited for when the pointer has not left it, as no leave would then close it', () => {
		expect(hovered).toMatchObject({ mode: { kind: 'hovering', phase: 'impatient' } });
		expect(brnOuterWaits(hovered, root)).toBe(false);
	});

	it('is not waited for when focus, code or a press opened it, nor once a press has pinned it', () => {
		const focused = run(
			[{ type: 'hover-enter', trigger: T1, delay: 0, via: 'focus', warm: false }, alone],
			[leave, alone],
		).state;
		expect(focused).toMatchObject({ kind: 'open', mode: { kind: 'hovering' } });
		expect(brnOuterWaits(focused, root)).toBe(false);
		expect(brnOuterWaits(run(...byCode).state, root)).toBe(false);
		const press: BrnPopoverEvent = {
			type: 'trigger-press',
			trigger: T1,
			input: 'mouse',
			action: 'activate',
			release: 'consumed',
		};
		expect(brnOuterWaits(run([press, alone]).state, root)).toBe(false);
		expect(brnOuterWaits(run(...opened, [press, alone]).state, root)).toBe(false);
	});

	it('is not waited for as a child of a menu, as a kind that stands apart, or once it closes', () => {
		expect(brnOuterWaits(left, { ...root, child: true })).toBe(false);
		expect(brnOuterWaits(left, { ...root, hover: 'not-waited-for' })).toBe(false);
		expect(brnOuterWaits(run(...opened, [{ type: 'escape-key' }, alone]).state, root)).toBe(false);
	});

	it('tells that the pointer closed it only when it did', () => {
		const byPointer: Seen[] = [...opened, [leave, alone], [closeTimer, alone]];
		expect(brnNestedClosedBy(run(...byPointer).state)).toBe('pointer');
		const finished = run(...byPointer, [{ type: 'program-unmount' }, alone]).state;
		expect(finished.kind).toBe('closed');
		expect(brnNestedClosedBy(finished)).toBe('pointer');
		expect(brnNestedClosedBy(run(...opened, [{ type: 'escape-key' }, alone]).state)).toBe('other');
		expect(brnNestedClosedBy(run(...opened, [{ type: 'destroyed' }, alone]).state)).toBe('other');
	});
});
