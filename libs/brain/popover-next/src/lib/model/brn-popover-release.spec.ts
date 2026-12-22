import { brnMs } from '@spartan-ng/brain/core';
import { brnDefaultContext } from './brn-popover-context';
import type { BrnPopoverContext, BrnPopoverEvent, BrnPopoverState, BrnPopoverStep } from './brn-popover-model';
import { toBrnTriggerId } from './brn-popover-model';
import { brnReleaseTimingOf } from './brn-popover-release';
import { initialBrnPopoverState, nextBrnPopoverState } from './brn-popover-transition';

const T1 = toBrnTriggerId('t1');
const plain = brnDefaultContext(false);

const enter: BrnPopoverEvent = { type: 'hover-enter', trigger: T1, delay: 300, via: 'hover', warm: false };
const openTimer: BrnPopoverEvent = { type: 'timer-elapsed', timer: 'hover-open', trigger: T1 };
const closeTimer: BrnPopoverEvent = { type: 'timer-elapsed', timer: 'hover-close', trigger: null };
const press: BrnPopoverEvent = {
	type: 'trigger-press',
	trigger: T1,
	input: 'mouse',
	action: 'activate',
	release: 'consumed',
};
const released = (closeDelay: number): BrnPopoverEvent => ({
	type: 'parent-released',
	timing: { kind: 'after-delay', closeDelay: brnMs(closeDelay) },
	release: 'asked',
});
const releasedNow: BrnPopoverEvent = {
	type: 'parent-released',
	timing: { kind: 'now' },
	release: 'asked',
};

function run(context: BrnPopoverContext, events: readonly BrnPopoverEvent[]) {
	let state: BrnPopoverState = initialBrnPopoverState(false, context);
	const steps: BrnPopoverStep[] = [];
	for (const event of events) {
		const step = nextBrnPopoverState(state, event, context);
		steps.push(step);
		state = step.state;
	}
	return { state, steps };
}

describe('parent-released', () => {
	it('forgets a hover that was about to open a closed popover', () => {
		const { state, steps } = run(plain, [enter, released(0), openTimer]);
		expect(steps[1]?.commands).toEqual([{ type: 'cancel-timer', timer: 'hover-open' }]);
		expect(state).toMatchObject({ kind: 'closed', pendingOpen: null });
	});

	it('closes a popover that follows the hover after the close delay', () => {
		const { state, steps } = run(plain, [enter, openTimer, released(150)]);
		expect(state).toMatchObject({ kind: 'open', mode: { kind: 'hovering', phase: 'leaving', returnsTo: 'following' } });
		expect(steps[2]?.commands).toContainEqual({ type: 'start-timer', timer: 'hover-close', ms: 150, trigger: null });
		const closed = nextBrnPopoverState(state, closeTimer, plain);
		expect(closed.state).toMatchObject({ kind: 'closing', reason: 'trigger-hover', cause: 'hover-ended' });
	});

	it('closes a pinned popover at once without moving focus, with the reason none', () => {
		const { state, steps } = run(plain, [press, released(150)]);
		expect(state).toMatchObject({ kind: 'closing', reason: 'none', cause: 'dismissed' });
		expect(steps[1]?.request).toEqual({ open: false, reason: 'none', trigger: T1 });
		expect(steps[1]?.commands.map((command) => command.type)).toEqual([
			'leave-tree',
			'cancel-focus-frame',
			'owner-changed',
		]);
	});

	it('closes a pinned popover that traps focus, which focus-out would keep open', () => {
		const modal: BrnPopoverContext = { ...plain, modal: 'trap-focus' };
		const { state, steps } = run(modal, [press, released(0)]);
		expect(state).toMatchObject({ kind: 'closing', reason: 'none', cause: 'dismissed' });
		expect(steps[1]?.commands.map((command) => command.type)).toEqual([
			'leave-tree',
			'cancel-focus-frame',
			'restore-outside',
			'owner-changed',
		]);
		const focusOut = run(modal, [press, { type: 'focus-out' }]);
		expect(focusOut.state).toMatchObject({ kind: 'open', mode: { kind: 'pinned' } });
	});

	it('closes a popover that follows the hover at once when released now', () => {
		const { state, steps } = run(plain, [enter, openTimer, releasedNow]);
		expect(state).toMatchObject({ kind: 'closing', reason: 'trigger-hover', cause: 'hover-ended' });
		expect(steps[2]?.request).toEqual({ open: false, reason: 'trigger-hover', trigger: T1 });
		expect(steps[2]?.commands.map((command) => command.type)).toEqual([
			'leave-tree',
			'cancel-focus-frame',
			'cancel-timer',
			'cancel-timer',
			'owner-changed',
		]);
	});

	it('stops the close delay of a leaving popover when released now', () => {
		const { state, steps } = run(plain, [enter, openTimer, released(150), releasedNow]);
		expect(state).toMatchObject({ kind: 'closing', cause: 'hover-ended' });
		expect(steps[3]?.commands).toContainEqual({ type: 'cancel-timer', timer: 'hover-close' });
		expect(steps[3]?.commands).not.toContainEqual(expect.objectContaining({ type: 'start-timer' }));
	});

	it('gives the reason none, not a hover reason, when it releases a hovering popover code opened', () => {
		const leave: BrnPopoverEvent = {
			type: 'hover-leave',
			closeDelay: brnMs(0),
			from: { kind: 'trigger', trigger: T1 },
			via: 'hover',
		};
		const { state } = run(plain, [{ type: 'program-open', trigger: T1 }, leave, releasedNow]);
		expect(state).toMatchObject({ kind: 'closing', reason: 'none', cause: 'hover-ended' });
	});

	it('closes a pinned popover at once when released now', () => {
		const { state } = run(plain, [press, releasedNow]);
		expect(state).toMatchObject({ kind: 'closing', reason: 'none', cause: 'dismissed' });
	});

	it('forgets a hover that was about to reopen a closing popover', () => {
		const { state, steps } = run(plain, [press, { type: 'escape-key' }, enter, released(0)]);
		expect(steps[3]?.commands).toEqual([{ type: 'cancel-timer', timer: 'hover-open' }]);
		expect(state).toMatchObject({ kind: 'closing', pendingOpen: null });
	});
});

describe('a popover that hover releases from a program pin', () => {
	const tooltip: BrnPopoverContext = { ...plain, closeOnFocusOut: false, programPinReleasedBy: 'any-leave' };
	const programOpen: BrnPopoverEvent = { type: 'program-open', trigger: T1 };
	const leaveFrom = (from: 'popup' | 't2'): BrnPopoverEvent => ({
		type: 'hover-leave',
		closeDelay: brnMs(200),
		from: from === 'popup' ? { kind: 'popup' } : { kind: 'trigger', trigger: toBrnTriggerId(from) },
		via: 'hover',
	});

	it('stays open on focus-out', () => {
		const { state, steps } = run(tooltip, [programOpen, { type: 'focus-out' }]);
		expect(steps[1]?.commands).toEqual([]);
		expect(state).toMatchObject({ kind: 'open', mode: { kind: 'pinned', since: 'program' } });
	});

	it('starts the close delay when the pointer leaves the popup or another trigger', () => {
		for (const from of ['popup', 't2'] as const) {
			const { state, steps } = run(tooltip, [programOpen, leaveFrom(from)]);
			expect(state).toMatchObject({ kind: 'open', mode: { kind: 'hovering', phase: 'leaving' } });
			expect(steps[1]?.commands).toContainEqual({ type: 'start-timer', timer: 'hover-close', ms: 200, trigger: null });
			const closed = nextBrnPopoverState(state, closeTimer, tooltip);
			expect(closed.state).toMatchObject({ kind: 'closing', reason: 'trigger-hover', cause: 'hover-ended' });
		}
	});

	it('keeps the pin of a popover without the setting when the pointer leaves the popup', () => {
		const { state } = run(plain, [programOpen, leaveFrom('popup')]);
		expect(state).toMatchObject({ kind: 'open', mode: { kind: 'pinned', since: 'program' } });
	});

	it.each([
		{ name: 'none, as before', release: 'asked', expected: 'none' },
		{ name: 'sibling-open when the parent closed unasked', release: 'unasked', expected: 'sibling-open' },
	] as const)('closes a pinned popover released by its parent with $name', ({ release, expected }) => {
		const { state, steps } = run(plain, [press, { type: 'parent-released', timing: { kind: 'now' }, release }]);
		expect(state).toMatchObject({ kind: 'closing', reason: expected, cause: 'dismissed' });
		expect(steps[1]?.request).toEqual({ open: false, reason: expected, trigger: T1 });
	});

	it('gives a close delay of 0 as a release now, and any other as a release after that delay', () => {
		expect(brnReleaseTimingOf(brnMs(0))).toEqual({ kind: 'now' });
		expect(brnReleaseTimingOf(brnMs(150))).toEqual({ kind: 'after-delay', closeDelay: 150 });
	});
});
