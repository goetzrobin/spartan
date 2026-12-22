import { brnMs } from '@spartan-ng/brain/core';
import { itemAt } from '@spartan-ng/brain/testing';
import { brnDefaultContext } from './brn-popover-context';
import { brnPopoverActiveTrigger, brnPopoverTriggerStatus } from './brn-popover-derived';
import type { BrnPopoverContext, BrnPopoverEvent, BrnPopoverState, BrnPopoverStep } from './brn-popover-model';
import { toBrnTriggerId } from './brn-popover-model';
import { initialBrnPopoverState, nextBrnPopoverState } from './brn-popover-transition';

const T1 = toBrnTriggerId('t1');
const T2 = toBrnTriggerId('t2');
const T3 = toBrnTriggerId('t3');

const press = (trigger = T1, input: 'mouse' | 'touch' = 'mouse'): BrnPopoverEvent => ({
	type: 'trigger-press',
	trigger,
	input,
	action: 'activate',
	release: 'consumed',
});
const enter = (trigger = T1): BrnPopoverEvent => ({
	type: 'hover-enter',
	trigger,
	delay: 300,
	via: 'hover',
	warm: false,
});
const openTimer: BrnPopoverEvent = { type: 'timer-elapsed', timer: 'hover-open', trigger: T1 };
const patient: BrnPopoverEvent = { type: 'timer-elapsed', timer: 'patient-click', trigger: null };
const escape: BrnPopoverEvent = { type: 'escape-key' };

function run(events: BrnPopoverEvent[], context: BrnPopoverContext = brnDefaultContext(false)) {
	let state: BrnPopoverState = initialBrnPopoverState(false, context);
	const steps: BrnPopoverStep[] = [];
	for (const event of events) {
		const step = nextBrnPopoverState(state, event, context);
		steps.push(step);
		state = step.state;
	}
	return { state, steps };
}

describe('BrnPopover model, several triggers', () => {
	it.each(['mouse', 'touch'] as const)(
		'a %s press opens and a second press closes; other triggers stay inactive [detached-6, detached-7]',
		(input) => {
			const { state, steps } = run([press(T1, input), press(T1, input)]);
			expect(brnPopoverActiveTrigger(itemAt(steps, 0, 'steps').state)).toBe(T1);
			expect(brnPopoverTriggerStatus(itemAt(steps, 0, 'steps').state, T3)).toBe('inactive');
			expect(state).toMatchObject({ kind: 'closing', reason: 'trigger-press' });
		},
	);

	it('a modal popup closes from the Close part [detached-8]', () => {
		const context = { ...brnDefaultContext(false), modal: true, closePart: true };
		const { state } = run([press(T1), { type: 'close-press', reason: 'close-press' }], context);
		expect(state).toMatchObject({ kind: 'closing', reason: 'close-press' });
	});

	it('a hover opens it, and after the patient-click time a leave and a close by code close it [detached-10]', () => {
		const { steps, state } = run([
			enter(),
			openTimer,
			patient,
			{ type: 'hover-leave', closeDelay: brnMs(0), from: { kind: 'popup' }, via: 'hover' },
			{ type: 'program-close' },
		]);
		expect(itemAt(steps, 1, 'steps').state).toMatchObject({
			kind: 'open',
			mode: { kind: 'hovering', phase: 'impatient' },
		});
		expect(state.kind).toBe('closing');
	});

	it('a press takes over a hover-opened popup and marks the trigger pressed [detached-11]', () => {
		const { state } = run([enter(), openTimer, press(T1)]);
		expect(state).toMatchObject({ kind: 'open', mode: { kind: 'pinned', since: 'early-click' } });
		expect(brnPopoverTriggerStatus(state, T1)).toBe('pressed');
	});

	it.each([T1, T2, T3])(
		'any trigger opens it, and only that one is active (%s) [detached-conformance-1]',
		(trigger) => {
			const { state } = run([press(trigger)]);
			for (const other of [T1, T2, T3]) {
				expect(brnPopoverTriggerStatus(state, other) === 'inactive').toBe(other !== trigger);
			}
		},
	);

	it('an Escape close reports the trigger it was opened from [detached-conformance-3]', () => {
		const { steps } = run([press(T2), escape]);
		expect(itemAt(steps, 1, 'steps').request).toEqual({ open: false, reason: 'escape-key', trigger: T2 });
	});

	it('after the opening trigger is removed it stays open, and a close reports no trigger [detached-conformance-4]', () => {
		const { steps } = run([press(T2), { type: 'trigger-removed', trigger: T2 }, escape]);
		expect(itemAt(steps, 1, 'steps').state.kind).toBe('open');
		expect(itemAt(steps, 2, 'steps').request).toEqual({ open: false, reason: 'escape-key', trigger: null });
	});

	it('opening by code with a trigger makes that trigger active [detached-conformance-11]', () => {
		const { steps } = run([{ type: 'program-open', trigger: T2 }, { type: 'program-close' }]);
		expect(brnPopoverActiveTrigger(itemAt(steps, 0, 'steps').state)).toBe(T2);
		expect(itemAt(steps, 1, 'steps').state.kind).toBe('closing');
	});
	it('a controlled triggerId marks that trigger active when the parent opens it [detached-conformance-6]', () => {
		const context = { ...brnDefaultContext(true), triggerId: T2 };
		const { state } = run([{ type: 'open-input', open: true }], context);
		expect(brnPopoverActiveTrigger(state)).toBe(T2);
		expect(brnPopoverTriggerStatus(state, T1)).toBe('inactive');
	});

	it('a default trigger id opens it on that trigger [detached-conformance-7]', () => {
		const context = { ...brnDefaultContext(false), triggerId: T3 };
		expect(brnPopoverActiveTrigger(initialBrnPopoverState(true, context))).toBe(T3);
		const { state } = run([{ type: 'open-input', open: true }], context);
		expect(brnPopoverActiveTrigger(state)).toBe(T3);
	});

	it('switching triggers changes the active trigger the payload is read from [detached-conformance-2]', () => {
		const { steps } = run([press(T1), press(T2)]);
		expect(brnPopoverActiveTrigger(itemAt(steps, 0, 'steps').state)).toBe(T1);
		expect(brnPopoverActiveTrigger(itemAt(steps, 1, 'steps').state)).toBe(T2);
		expect(itemAt(steps, 1, 'steps').state.kind).toBe('open');
	});

	it('after a switch, the focus guards follow the new trigger and the close reports it [detached-23]', () => {
		const { steps } = run([press(T1), press(T2), { type: 'focus-guard', guard: 'before-trigger' }]);
		expect(brnPopoverTriggerStatus(itemAt(steps, 1, 'steps').state, T1)).toBe('inactive');
		expect(itemAt(steps, 2, 'steps').request).toMatchObject({ open: false, trigger: T2 });
	});
});

describe('BrnPopover model, a trigger removed while its hover is pending', () => {
	const removed = (trigger = T1): BrnPopoverEvent => ({ type: 'trigger-removed', trigger });

	it('forgets the pending open of a closed popover', () => {
		const { state, steps } = run([enter(), removed()]);
		expect(steps[1]?.commands).toEqual([{ type: 'cancel-timer', timer: 'hover-open' }]);
		expect(state).toMatchObject({ kind: 'closed', pendingOpen: null });
	});

	it('keeps a pending open for another trigger', () => {
		const { state, steps } = run([enter(), removed(T2)]);
		expect(steps[1]?.commands).toEqual([]);
		expect(state).toMatchObject({ kind: 'closed', pendingOpen: { trigger: T1 } });
	});

	it('forgets the pending open of a closing popover', () => {
		const { state, steps } = run([press(), escape, enter(), removed()]);
		expect(steps[3]?.commands).toEqual([{ type: 'cancel-timer', timer: 'hover-open' }]);
		expect(state).toMatchObject({ kind: 'closing', pendingOpen: null });
	});

	it('forgets the pending switch of a pinned popover, and keeps its owner', () => {
		const { state, steps } = run([press(), enter(T2), removed(T2)]);
		expect(steps[2]?.commands).toEqual([{ type: 'cancel-timer', timer: 'hover-open' }]);
		expect(state).toMatchObject({ kind: 'open', owner: { trigger: T1 }, mode: { kind: 'pinned', pendingOpen: null } });
	});
});

describe('BrnPopover model, a removed owner closes when the context says so', () => {
	const closing: BrnPopoverContext = { ...brnDefaultContext(false), ownerRemoved: 'close' };

	it('closes as dismissed with no reason when its owning trigger is removed', () => {
		const { state, steps } = run([enter(), openTimer, { type: 'trigger-removed', trigger: T1 }], closing);
		expect(steps[2]?.request).toEqual({ open: false, reason: 'none', trigger: T1 });
		expect(state).toMatchObject({ kind: 'closing', reason: 'none', cause: 'dismissed' });
	});

	it('stays open when another trigger is removed', () => {
		const { state } = run([enter(), openTimer, { type: 'trigger-removed', trigger: T2 }], closing);
		expect(state).toMatchObject({ kind: 'open', owner: { trigger: T1 } });
	});

	it('detaches the removed owner, uses up its close number and forgets a pending switch when refused', () => {
		const opened = run([press(), enter(T2)], closing).state;
		const step = nextBrnPopoverState(opened, { type: 'trigger-removed', trigger: T1 }, closing);
		expect(step.request).toEqual({ open: false, reason: 'none', trigger: T1 });
		const removedPending = nextBrnPopoverState(opened, { type: 'trigger-removed', trigger: T2 }, closing);
		expect(removedPending.request).toBeNull();
		expect(step.request === null ? null : step.refused).toEqual({
			kind: 'step',
			state: { ...opened, owner: { kind: 'program', trigger: null, fallback: null, removed: T1 }, closes: 1 },
			commands: [{ type: 'owner-changed', change: { kind: 'unowned-open' } }],
		});
	});

	it('stays open when the old owner is removed while the trigger id waits for its trigger, and closes when that trigger goes', () => {
		const pendingT2: BrnPopoverEvent = { type: 'trigger-id-input', target: { kind: 'unmounted', trigger: T2 } };
		const { steps, state } = run(
			[
				press(),
				pendingT2,
				{ type: 'trigger-removed', trigger: T1 },
				{ type: 'trigger-mounted', trigger: T2 },
				{ type: 'trigger-removed', trigger: T2 },
			],
			closing,
		);
		expect(steps[1]?.state).toMatchObject({ kind: 'open', owner: { trigger: T1 }, pendingTrigger: T2 });
		expect(steps[2]?.request).toBeNull();
		expect(steps[2]?.state).toMatchObject({
			kind: 'open',
			owner: { kind: 'program', trigger: null, fallback: null, removed: T1 },
			pendingTrigger: T2,
		});
		expect(steps[3]?.state).toMatchObject({ kind: 'open', owner: { trigger: T2 }, pendingTrigger: null });
		expect(steps[4]?.request).toEqual({ open: false, reason: 'none', trigger: T2 });
		expect(state).toMatchObject({ kind: 'closing', reason: 'none', cause: 'dismissed' });
	});

	it('leaves the popover as it was when any other request is refused', () => {
		const step = nextBrnPopoverState(run([]).state, press(), brnDefaultContext(false));
		expect(step.request === null ? null : step.refused).toEqual({ kind: 'unchanged' });
	});
});

describe('BrnPopover model, a trigger that is disabled', () => {
	const disabledT1: BrnPopoverContext = { ...brnDefaultContext(false), disabledTriggers: new Set([T1]) };
	const disabledT2: BrnPopoverContext = { ...brnDefaultContext(false), disabledTriggers: new Set([T2]) };
	const disabled = (trigger = T1): BrnPopoverEvent => ({ type: 'trigger-disabled', trigger });

	function runIn(before: BrnPopoverEvent[], last: BrnPopoverEvent, context: BrnPopoverContext) {
		const { state } = run(before);
		return nextBrnPopoverState(state, last, context);
	}

	it('closes the popover it owns as dismissed by disabled', () => {
		const step = runIn([enter(), openTimer], disabled(), disabledT1);
		expect(step.request).toEqual({ open: false, reason: 'disabled', trigger: T1 });
		expect(step.state).toMatchObject({ kind: 'closing', reason: 'disabled', cause: 'dismissed' });
	});

	it('leaves a popover another trigger owns open', () => {
		const step = runIn([enter(), openTimer], disabled(T2), disabledT2);
		expect(step.commands).toEqual([]);
		expect(step.state).toMatchObject({ kind: 'open', owner: { trigger: T1 } });
	});

	it('forgets its pending open in every state', () => {
		const closed = runIn([enter()], disabled(), disabledT1);
		expect(closed.commands).toEqual([{ type: 'cancel-timer', timer: 'hover-open' }]);
		expect(closed.state).toMatchObject({ kind: 'closed', pendingOpen: null });
		const closing = runIn([press(), escape, enter()], disabled(), disabledT1);
		expect(closing.commands).toEqual([{ type: 'cancel-timer', timer: 'hover-open' }]);
		expect(closing.state).toMatchObject({ kind: 'closing', pendingOpen: null });
		const pinned = runIn([press(), enter(T2)], disabled(T2), disabledT2);
		expect(pinned.commands).toEqual([{ type: 'cancel-timer', timer: 'hover-open' }]);
		expect(pinned.state).toMatchObject({ kind: 'open', owner: { trigger: T1 }, mode: { pendingOpen: null } });
	});
});

describe('BrnPopover model, a trigger whose press only closes', () => {
	const closes: BrnPopoverContext = { ...brnDefaultContext(false), triggerPress: new Map([[T1, 'closes']]) };
	const ignored: BrnPopoverContext = { ...brnDefaultContext(false), triggerPress: new Map([[T1, 'ignored']]) };

	it('closes an open popover as dismissed by the press, without moving focus', () => {
		const { state, steps } = run([enter(), openTimer, press()], closes);
		expect(steps[2]?.request).toEqual({ open: false, reason: 'trigger-press', trigger: T1 });
		expect(steps[2]?.commands.some((command) => command.type === 'focus')).toBe(false);
		expect(state).toMatchObject({ kind: 'closing', reason: 'trigger-press', cause: 'dismissed' });
	});

	it('never opens a closed popover, and forgets its pending hover', () => {
		const { state, steps } = run([enter(), press()], closes);
		expect(steps[1]?.request).toBeNull();
		expect(steps[1]?.commands).toEqual([{ type: 'cancel-timer', timer: 'hover-open' }]);
		expect(state).toMatchObject({ kind: 'closed', pendingOpen: null });
	});

	it('does nothing when the press is ignored', () => {
		const opened = run([enter(), openTimer], ignored).state;
		expect(nextBrnPopoverState(opened, press(), ignored)).toEqual({ state: opened, commands: [], request: null });
		const pending = run([enter()], ignored).state;
		expect(nextBrnPopoverState(pending, press(), ignored).state).toBe(pending);
	});

	it('uses the unlisted setting for a trigger the context does not list', () => {
		const unlisted: BrnPopoverContext = { ...brnDefaultContext(false), unlistedTriggerPress: 'ignored' };
		const closed = run([], unlisted).state;
		expect(nextBrnPopoverState(closed, press(), unlisted)).toEqual({ state: closed, commands: [], request: null });
		expect(nextBrnPopoverState(closed, press(), brnDefaultContext(false)).state).toMatchObject({ kind: 'open' });
	});
});

describe('BrnPopover model, a hover leave while closed or closing', () => {
	const leaveFrom = (trigger: typeof T1): BrnPopoverEvent => ({
		type: 'hover-leave',
		closeDelay: brnMs(0),
		from: { kind: 'trigger', trigger },
		via: 'hover',
	});

	it('forgets a pending open only when the trigger it waits on is left', () => {
		const pending = run([enter()]).state;
		expect(nextBrnPopoverState(pending, leaveFrom(T2), brnDefaultContext(false))).toEqual({
			state: pending,
			commands: [],
			request: null,
		});
		const left = nextBrnPopoverState(pending, leaveFrom(T1), brnDefaultContext(false));
		expect(left.commands).toEqual([{ type: 'cancel-timer', timer: 'hover-open' }]);
		expect(left.state).toMatchObject({ kind: 'closed', pendingOpen: null });
	});

	it('forgets a pending reopen of a closing popover only when its trigger is left', () => {
		const closing = run([press(), { type: 'escape-key' }, enter()]).state;
		expect(nextBrnPopoverState(closing, leaveFrom(T2), brnDefaultContext(false)).state).toBe(closing);
		expect(nextBrnPopoverState(closing, leaveFrom(T1), brnDefaultContext(false)).state).toMatchObject({
			kind: 'closing',
			pendingOpen: null,
		});
	});
});

describe('BrnPopover model, a reopen by the open input after a close by it', () => {
	const controlled = brnDefaultContext(true);
	const opened: BrnPopoverEvent = { type: 'open-input', open: true };
	const closed: BrnPopoverEvent = { type: 'open-input', open: false };
	const exited: BrnPopoverEvent = { type: 'exit-finished' };
	const hoverThenPropClose = [enter(), openTimer, opened, patient, closed];

	it('keeps the popup open when the last hovered trigger is pressed [detached-12]', () => {
		const { state, steps } = run([...hoverThenPropClose, exited, opened, press(T1)], controlled);
		expect(steps[6]?.state).toMatchObject({ kind: 'open', mode: { kind: 'hovering', phase: 'held' } });
		expect(steps[6]?.commands).not.toContainEqual(expect.objectContaining({ timer: 'patient-click' }));
		expect(steps[7]?.request).toBeNull();
		expect(state).toMatchObject({ kind: 'open', mode: { kind: 'pinned', since: 'early-click' } });
	});

	it('keeps it the same way when the reopen comes before the exit ends [detached-12]', () => {
		const { state, steps } = run([...hoverThenPropClose, opened, press(T1)], controlled);
		expect(steps[6]?.request).toBeNull();
		expect(state).toMatchObject({ kind: 'open', mode: { kind: 'pinned', since: 'early-click' } });
	});

	it('closes on the press when the earlier close was asked for, not made by the input', () => {
		const { steps } = run([enter(), openTimer, opened, patient, escape, closed, exited, opened, press(T1)], controlled);
		expect(steps[8]?.request).toMatchObject({ open: false, reason: 'trigger-press' });
	});

	it('closes on the press when the popup closed by the input had been opened by a press', () => {
		const { steps } = run([press(T1), opened, closed, exited, opened, press(T1)], controlled);
		expect(steps[5]?.request).toMatchObject({ open: false, reason: 'trigger-press' });
	});
});
