import { brnPopoverInstant } from './brn-popover-derived';
import type { BrnPopoverContext, BrnPopoverEvent, BrnPopoverState, BrnPopoverStep } from './brn-popover-model';
import { toBrnTriggerId } from './brn-popover-model';
import { initialBrnPopoverState, nextBrnPopoverState } from './brn-popover-transition';

const T1 = toBrnTriggerId('t1');
const T2 = toBrnTriggerId('t2');

function context(overrides: Partial<BrnPopoverContext> = {}): BrnPopoverContext {
	return {
		controlled: false,
		triggerId: null,
		modal: false,
		closePart: false,
		keepMounted: false,
		scrollBehavior: 'reposition',
		disabledTriggers: new Set(),
		finalFocus: 'trigger',
		closeOnEscape: true,
		closeOnOutsidePress: true,
		triggerRenamed: 'follow',
		...overrides,
	};
}

const enter: BrnPopoverEvent = { type: 'hover-enter', trigger: T1, delay: 300, via: 'hover' };
const leave: BrnPopoverEvent = { type: 'hover-leave', closeDelay: 50, from: 'other-trigger' };
const openTimer: BrnPopoverEvent = { type: 'timer-elapsed', timer: 'hover-open', trigger: T1 };
const closeTimer: BrnPopoverEvent = { type: 'timer-elapsed', timer: 'hover-close', trigger: null };

function run(events: BrnPopoverEvent[], ctx = context()): { state: BrnPopoverState; steps: BrnPopoverStep[] } {
	let state = initialBrnPopoverState(false, ctx);
	const steps: BrnPopoverStep[] = [];
	for (const event of events) {
		const step = nextBrnPopoverState(state, event, ctx);
		steps.push(step);
		state = step.state;
	}
	return { state, steps };
}

const commandsOf = (step: BrnPopoverStep | undefined) => step?.commands ?? [];

describe('BrnPopover model, hover', () => {
	it('starts the open timer on hover and opens when it runs out, without moving focus', () => {
		const { state, steps } = run([enter, openTimer]);
		expect(commandsOf(steps[0])).toEqual([{ type: 'start-timer', timer: 'hover-open', ms: 300, trigger: T1 }]);
		expect(state).toMatchObject({ kind: 'open', owner: { trigger: T1, gesture: { kind: 'hover', via: 'hover' } } });
		expect(steps[1]?.request).toEqual({ open: true, reason: 'trigger-hover', trigger: T1 });
		expect(commandsOf(steps[1]).map((command) => command.type)).not.toContain('focus');
	});

	it('cancels the open timer when the pointer leaves first', () => {
		const { steps } = run([enter, leave]);
		expect(commandsOf(steps[1])).toEqual([{ type: 'cancel-timer', timer: 'hover-open' }]);
	});

	it('does not open from hover on a disabled trigger [trigger-5]', () => {
		const ctx = context({ disabledTriggers: new Set([T1]) });
		const { state, steps } = run([enter, openTimer], ctx);
		expect(commandsOf(steps[0])).toEqual([]);
		expect(state.kind).toBe('closed');
	});

	it('closes after the close delay once the pointer leaves, and a return cancels it [root-19]', () => {
		const { steps, state } = run([enter, openTimer, leave, enter, leave, closeTimer]);
		expect(commandsOf(steps[2])).toContainEqual({ type: 'start-timer', timer: 'hover-close', ms: 50, trigger: null });
		expect(commandsOf(steps[3])).toContainEqual({ type: 'cancel-timer', timer: 'hover-close' });
		expect(state.kind).toBe('closing');
		expect(steps[5]?.request).toMatchObject({ open: false, reason: 'trigger-hover' });
		expect(commandsOf(steps[5]).map((command) => command.type)).not.toContain('focus');
	});

	it('ignores hover on a popover that a press opened', () => {
		const press: BrnPopoverEvent = { type: 'trigger-press', trigger: T1, input: 'mouse' };
		const { state, steps } = run([press, leave, closeTimer]);
		expect(commandsOf(steps[1]).map((command) => command.type)).not.toContain('start-timer');
		expect(state.kind).toBe('open');
	});

	it('restarts the open timer while the pointer moves over the trigger, and only then [root-18]', () => {
		const move: BrnPopoverEvent = { type: 'hover-move', trigger: T1, delay: 300 };
		const { steps } = run([move, enter, move, leave, move]);
		expect(commandsOf(steps[0])).toEqual([]);
		expect(commandsOf(steps[2])).toEqual([{ type: 'start-timer', timer: 'hover-open', ms: 300, trigger: T1 }]);
		expect(commandsOf(steps[4])).toEqual([]);
	});

	it('reopens at once when the trigger is hovered again during a hover close [root-20]', () => {
		const { state, steps } = run([enter, openTimer, leave, closeTimer, enter]);
		expect(steps[3]?.state.kind).toBe('closing');
		expect(state).toMatchObject({
			kind: 'open',
			owner: { trigger: T1, gesture: { kind: 'hover', via: 'hover' } },
			mode: { kind: 'hovering', phase: 'impatient' },
		});
		expect(steps[4]?.request).toEqual({ open: true, reason: 'trigger-hover', trigger: T1 });
		expect(commandsOf(steps[4])).not.toContainEqual(expect.objectContaining({ timer: 'hover-open' }));
	});

	it('cancels a pending hover open when close() is called [root-82]', () => {
		const { state, steps } = run([enter, { type: 'program-close' }, openTimer]);
		expect(commandsOf(steps[1])).toEqual([{ type: 'cancel-timer', timer: 'hover-open' }]);
		expect(steps[1]?.request).toBeNull();
		expect(state.kind).toBe('closed');
	});

	it('sticks after a press inside the popup, and the next hover open does not [root-4]', () => {
		const escape: BrnPopoverEvent = { type: 'escape-key' };
		const exit: BrnPopoverEvent = { type: 'exit-finished' };
		const pressInside: BrnPopoverEvent = { type: 'popup-press' };
		const { state, steps } = run([
			enter,
			openTimer,
			pressInside,
			leave,
			closeTimer,
			escape,
			exit,
			enter,
			openTimer,
			leave,
			closeTimer,
		]);
		expect(steps[4]?.state).toMatchObject({ kind: 'open', mode: { kind: 'pinned', since: 'popup-press' } });
		expect(steps[8]?.state).toMatchObject({ kind: 'open', mode: { kind: 'hovering', phase: 'impatient' } });
		expect(state.kind).toBe('closing');
	});
});

describe('BrnPopover model, hover between triggers', () => {
	const enterSecond: BrnPopoverEvent = { type: 'hover-enter', trigger: T2, delay: 2000, via: 'hover' };
	const secondTimer: BrnPopoverEvent = { type: 'timer-elapsed', timer: 'hover-open', trigger: T2 };
	const exit: BrnPopoverEvent = { type: 'exit-finished' };

	it('moves a hover-opened popup to another hovered trigger at once, without its delay', () => {
		const { state, steps } = run([enter, openTimer, enterSecond]);
		expect(state).toMatchObject({
			kind: 'open',
			owner: { trigger: T2, gesture: { kind: 'hover', via: 'hover' } },
			switchedFrom: T1,
		});
		expect(steps[2]?.request).toEqual({ open: true, reason: 'trigger-hover', trigger: T2 });
		expect(commandsOf(steps[2])).toContainEqual({ type: 'start-positioning', anchor: T2 });
		expect(commandsOf(steps[2])).not.toContainEqual(
			expect.objectContaining({ type: 'start-timer', timer: 'hover-open' }),
		);
	});

	it('moves it while the close delay of the first trigger runs, and stops that delay', () => {
		const { state, steps } = run([enter, openTimer, leave, enterSecond, closeTimer]);
		expect(commandsOf(steps[3])).toContainEqual({ type: 'cancel-timer', timer: 'hover-close' });
		expect(state).toMatchObject({
			kind: 'open',
			owner: { trigger: T2 },
			mode: { kind: 'hovering', phase: 'impatient' },
		});
	});

	it('only asks the parent to move a controlled popup', () => {
		const ctx = context({ controlled: true });
		let state = initialBrnPopoverState(false, ctx);
		for (const event of [enter, openTimer, { type: 'open-input', open: true } as const]) {
			state = nextBrnPopoverState(state, event, ctx).state;
		}
		const step = nextBrnPopoverState(state, enterSecond, ctx);
		expect(step.request).toEqual({ open: true, reason: 'trigger-hover', trigger: T2 });
		expect(step.state).toBe(state);
	});

	it('reopens at once from another trigger hovered during a hover close', () => {
		const { state, steps } = run([enter, openTimer, leave, closeTimer, enterSecond]);
		expect(steps[3]?.state.kind).toBe('closing');
		expect(state).toMatchObject({ kind: 'open', owner: { trigger: T2, gesture: { kind: 'hover', via: 'hover' } } });
		expect(commandsOf(steps[4])).toContainEqual({ type: 'start-positioning', anchor: T2 });
	});

	it('a hover during another kind of close waits for the delay, then reopens', () => {
		const { state, steps } = run([enter, openTimer, { type: 'escape-key' }, enterSecond, secondTimer]);
		expect(steps[3]?.state).toMatchObject({ kind: 'closing', pendingOpen: { trigger: T2, via: 'hover' } });
		expect(commandsOf(steps[3])).toEqual([{ type: 'start-timer', timer: 'hover-open', ms: 2000, trigger: T2 }]);
		expect(state).toMatchObject({ kind: 'open', owner: { trigger: T2, gesture: { kind: 'hover', via: 'hover' } } });
	});

	it('that pending hover outlives the end of the close, and a leave or close() drops it', () => {
		const escape: BrnPopoverEvent = { type: 'escape-key' };
		expect(run([enter, openTimer, escape, enterSecond, exit, secondTimer]).state.kind).toBe('open');
		expect(run([enter, openTimer, escape, enterSecond, leave, exit, secondTimer]).state.kind).toBe('closed');
		const closed = run([enter, openTimer, escape, enterSecond, { type: 'program-close' }, secondTimer]);
		expect(closed.state).toMatchObject({ kind: 'closing', pendingOpen: null });
	});

	it('focus reaching a trigger during a close that is not a hover close opens nothing', () => {
		const focus: BrnPopoverEvent = { type: 'hover-enter', trigger: T1, delay: 0, via: 'focus' };
		const { state, steps } = run([enter, openTimer, { type: 'escape-key' }, focus, openTimer]);
		expect(commandsOf(steps[3])).toEqual([]);
		expect(state.kind).toBe('closing');
	});

	it('open(id) moves an open popup to that trigger', () => {
		const { state, steps } = run([
			{ type: 'program-open', trigger: T1 },
			{ type: 'program-open', trigger: T2 },
			{ type: 'program-open', trigger: T2 },
		]);
		expect(steps[1]?.request).toEqual({ open: true, reason: 'imperative-action', trigger: T2 });
		expect(steps[1]?.commands).toContainEqual({ type: 'start-positioning', anchor: T2 });
		expect(steps[2]?.request).toBeNull();
		expect(state).toMatchObject({ kind: 'open', owner: { kind: 'program', trigger: T2 }, switchedFrom: T1 });
	});
});

describe('BrnPopover model, hover on a popup that no hover opened', () => {
	const opened: BrnPopoverEvent = { type: 'open-input', open: true };
	const leaveTrigger: BrnPopoverEvent = { type: 'hover-leave', closeDelay: 50, from: 'owner-trigger' };
	const leavePopup: BrnPopoverEvent = { type: 'hover-leave', closeDelay: 50, from: 'popup' };

	it('closes after the close delay when the pointer leaves its trigger', () => {
		const ctx = context({ triggerId: T1 });
		const { state, steps } = run([opened, leaveTrigger, closeTimer], ctx);
		expect(commandsOf(steps[1])).toContainEqual({ type: 'start-timer', timer: 'hover-close', ms: 50, trigger: null });
		expect(steps[2]?.request).toEqual({ open: false, reason: 'trigger-hover', trigger: T1 });
		expect(state.kind).toBe('closing');
	});

	it('stays open when the pointer leaves the popup', () => {
		const { state, steps } = run([opened, leavePopup, closeTimer], context({ triggerId: T1 }));
		expect(commandsOf(steps[1]).map((command) => command.type)).not.toContain('start-timer');
		expect(state.kind).toBe('open');
	});

	it('a return to the trigger before the delay ends puts it back as it was, modal parts included', () => {
		const ctx = context({ triggerId: T1, modal: true });
		const { state, steps } = run([opened, leaveTrigger, enter, closeTimer], ctx);
		expect(commandsOf(steps[1]).map((command) => command.type)).toEqual(
			expect.arrayContaining(['unlock-scroll', 'hide-backdrop']),
		);
		expect(commandsOf(steps[2]).map((command) => command.type)).toEqual(
			expect.arrayContaining(['cancel-timer', 'lock-scroll', 'show-backdrop']),
		);
		expect(state).toMatchObject({
			kind: 'open',
			mode: { kind: 'pinned', since: 'program' },
			owner: { kind: 'program', trigger: T1 },
		});
	});

	it('a press-opened popup still ignores the pointer leaving its trigger', () => {
		const press: BrnPopoverEvent = { type: 'trigger-press', trigger: T1, input: 'mouse' };
		expect(run([press, leaveTrigger, closeTimer]).state.kind).toBe('open');
	});

	it('asks to close for no reason and names no trigger when its trigger is gone, before or after the removal', () => {
		const gone: BrnPopoverEvent = { type: 'owner-gone', trigger: T1 };
		const removed: BrnPopoverEvent = { type: 'trigger-removed', trigger: T1 };
		for (const events of [
			[opened, gone],
			[opened, removed, gone],
			[enter, openTimer, removed, gone],
		]) {
			const { state, steps } = run(events, context({ triggerId: T1 }));
			expect(steps.at(-1)?.request).toEqual({ open: false, reason: 'none', trigger: null });
			expect(steps.at(-1)?.commands.map((command) => command.type)).not.toContain('focus');
			expect(state.kind).toBe('closing');
		}
		expect(run([opened, { type: 'owner-gone', trigger: T2 }], context({ triggerId: T1 })).state.kind).toBe('open');
	});
});

describe('BrnPopover model, opened by focus on a hover trigger', () => {
	const focus: BrnPopoverEvent = { type: 'hover-enter', trigger: T1, delay: 300, via: 'focus' };

	it('reports trigger-focus for the open and for the close after a leave, and follows hover like a hover open', () => {
		const { state, steps } = run([focus, openTimer, leave, closeTimer]);
		expect(steps[1]?.request).toEqual({ open: true, reason: 'trigger-focus', trigger: T1 });
		expect(steps[1]?.state).toMatchObject({
			kind: 'open',
			owner: { gesture: { kind: 'hover', via: 'focus' } },
			mode: { kind: 'hovering', phase: 'impatient' },
		});
		expect(steps[1]?.commands.map((command) => command.type)).not.toContain('focus');
		expect(steps[3]?.request).toEqual({ open: false, reason: 'trigger-focus', trigger: T1 });
		expect(state).toMatchObject({ kind: 'closing', reason: 'trigger-focus' });
	});

	it('is instant "focus" while open and after that close, and a hover open is not instant', () => {
		const opened = run([focus, openTimer]);
		expect(brnPopoverInstant(opened.state)).toBe('focus');
		expect(brnPopoverInstant(run([focus, openTimer, leave, closeTimer]).state)).toBe('focus');
		expect(brnPopoverInstant(run([enter, openTimer]).state)).toBeNull();
	});

	it('a pointer hover that follows a focus that has not opened yet opens as a hover', () => {
		const { steps } = run([focus, enter, openTimer]);
		expect(steps[2]?.request).toEqual({ open: true, reason: 'trigger-hover', trigger: T1 });
		expect(steps[0]?.state).toMatchObject({ kind: 'closed', pendingOpen: { trigger: T1, via: 'focus' } });
		expect(steps[1]?.state).toMatchObject({ kind: 'closed', pendingOpen: { trigger: T1, via: 'hover' } });
		expect(steps[2]?.state).toMatchObject({ kind: 'open', owner: { gesture: { kind: 'hover', via: 'hover' } } });
	});

	it('moving to another trigger by focus reports trigger-focus', () => {
		const second: BrnPopoverEvent = { type: 'hover-enter', trigger: T2, delay: 300, via: 'focus' };
		const { state, steps } = run([enter, openTimer, second]);
		expect(steps[2]?.request).toEqual({ open: true, reason: 'trigger-focus', trigger: T2 });
		expect(brnPopoverInstant(state)).toBe('trigger-change');
	});
});

describe('BrnPopover model, hover revoked', () => {
	const revoke = (closeDelay: number): BrnPopoverEvent => ({ type: 'hover-revoked', closeDelay });

	it('closes a hover-opened popover at once when revoked without a delay, as a hover that ended', () => {
		const { state, steps } = run([enter, openTimer, revoke(0)]);
		expect(steps[2]?.request).toEqual({ open: false, reason: 'trigger-hover', trigger: T1 });
		expect(state).toMatchObject({ kind: 'closing', cause: 'hover-ended' });
	});

	it('starts the close timer when revoked with a delay, and closes when it runs out', () => {
		const { state, steps } = run([enter, openTimer, revoke(120), closeTimer]);
		expect(steps[2]?.state).toMatchObject({ kind: 'open', mode: { kind: 'hovering', phase: 'leaving' } });
		expect(commandsOf(steps[2])).toContainEqual({ type: 'start-timer', timer: 'hover-close', ms: 120, trigger: null });
		expect(state).toMatchObject({ kind: 'closing', cause: 'hover-ended' });
	});

	it('keeps where a leave would return to when revoked while already leaving', () => {
		const programOpen: BrnPopoverEvent = { type: 'program-open', trigger: T1 };
		const ownerLeave: BrnPopoverEvent = { type: 'hover-leave', closeDelay: 50, from: 'owner-trigger' };
		const { state } = run([programOpen, ownerLeave, revoke(80)]);
		expect(state).toMatchObject({
			kind: 'open',
			mode: { kind: 'hovering', phase: 'leaving', returnsTo: 'pinned-by-program' },
		});
	});

	it('cancels a pending hover open when revoked while closed', () => {
		const { state, steps } = run([enter, revoke(0)]);
		expect(commandsOf(steps[1])).toEqual([{ type: 'cancel-timer', timer: 'hover-open' }]);
		expect(state).toMatchObject({ kind: 'closed', pendingOpen: null });
	});

	it('leaves a pinned popover open', () => {
		const press: BrnPopoverEvent = { type: 'trigger-press', trigger: T1, input: 'mouse' };
		const { state, steps } = run([press, revoke(0)]);
		expect(steps[1]?.request).toBeNull();
		expect(state).toMatchObject({ kind: 'open', mode: { kind: 'pinned', since: 'trigger-press' } });
	});
});
