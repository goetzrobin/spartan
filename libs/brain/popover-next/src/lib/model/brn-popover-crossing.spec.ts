import { brnMs } from '@spartan-ng/brain/core';
import type {
	BrnHoverSource,
	BrnPopoverContext,
	BrnPopoverEvent,
	BrnPopoverState,
	BrnPopoverStep,
} from './brn-popover-model';
import { toBrnTriggerId } from './brn-popover-model';
import { initialBrnPopoverState, nextBrnPopoverState } from './brn-popover-transition';

const T1 = toBrnTriggerId('t1');
const T2 = toBrnTriggerId('t2');

const context: BrnPopoverContext = {
	controlled: false,
	triggerId: null,
	modal: false,
	modalScrollLock: 'cover-on-touch',
	closePart: false,
	keepMounted: false,
	behaviorKeepsMounted: false,
	behaviorOwnsPlacement: 'never',
	scrollBehavior: 'reposition',
	disabledTriggers: new Set(),
	triggerPress: new Map(),
	unlistedTriggerPress: 'toggles',
	focusLeaveElsewhere: 'ends-hover',
	focusRecovery: 'popup',
	hoverOpenFocus: 'none',
	pointerReversal: 'ignored',
	triggerFocus: 'ignored',
	ownerRemoved: 'keep',
	announces: false,
	finalFocus: { kind: 'trigger', when: 'always', blockedBy: [] },
	closeOnEscape: true,
	closeOnOutsidePress: true,
	ignoresAdded: false,
	closeOnFocusOut: true,
	refusesClose: [],
	programPinReleasedBy: 'owner-leave',
	popupPress: 'pins',
	triggerRenamed: 'follow',
	hasChildren: false,
	nestedOpen: [],
	bubbles: { escapeKey: false, itemPress: false, popupTab: false },
};

const enter = (trigger = T1, delay = 300): BrnPopoverEvent => ({
	type: 'hover-enter',
	trigger,
	delay,
	via: 'hover',
	warm: false,
});
const openTimer = (trigger = T1): BrnPopoverEvent => ({ type: 'timer-elapsed', timer: 'hover-open', trigger });
const press = (trigger = T1, input: 'mouse' | 'touch' = 'mouse'): BrnPopoverEvent => ({
	type: 'trigger-press',
	trigger,
	input,
	action: 'activate',
	release: 'consumed',
});
const leave: BrnPopoverEvent = { type: 'hover-leave', closeDelay: brnMs(0), from: { kind: 'popup' }, via: 'hover' };
const closeTimer: BrnPopoverEvent = { type: 'timer-elapsed', timer: 'hover-close', trigger: null };
const patient: BrnPopoverEvent = { type: 'timer-elapsed', timer: 'patient-click', trigger: null };

function run(events: BrnPopoverEvent[]): { state: BrnPopoverState; steps: BrnPopoverStep[] } {
	let state = initialBrnPopoverState(false, context);
	const steps: BrnPopoverStep[] = [];
	for (const event of events) {
		const step = nextBrnPopoverState(state, event, context);
		steps.push(step);
		state = step.state;
	}
	return { state, steps };
}
const cross = (from: BrnHoverSource = { kind: 'trigger', trigger: T1 }): BrnPopoverEvent => ({
	type: 'hover-cross',
	closeDelay: brnMs(0),
	from,
	exit: { x: 0, y: 0 },
});
const track = {
	type: 'track-hover-exit',
	from: { kind: 'trigger', trigger: T1 },
	closeDelay: brnMs(0),
	exit: { x: 0, y: 0 },
};
const stopTracking = { type: 'stop-hover-exit-tracking' };

describe('BrnPopover model, the pointer crossing from the trigger to the popup', () => {
	it('starts tracking the pointer when it leaves a hover-opened trigger toward the popup [root-13]', () => {
		const { state, steps } = run([enter(), openTimer(), cross()]);
		expect(steps[2]?.commands).toContainEqual(track);
		expect(state).toMatchObject({ kind: 'open', mode: { kind: 'hovering', phase: 'crossing' } });
	});

	it('stops tracking when a press makes the popup click-sticky [root-13]', () => {
		const { state, steps } = run([enter(), openTimer(), cross(), press(), leave, closeTimer]);
		expect(steps[3]?.commands).toContainEqual(stopTracking);
		expect(state).toMatchObject({ kind: 'open', mode: { kind: 'pinned', since: 'early-click' } });
	});

	it('a patient press while crossing closes and stops tracking', () => {
		const { steps } = run([enter(), openTimer(), cross(), patient, press()]);
		expect(steps[3]?.state).toMatchObject({ mode: { kind: 'hovering', phase: 'crossing', patience: 'patient' } });
		expect(steps[4]?.state).toMatchObject({ kind: 'closing', reason: 'trigger-press' });
		expect(steps[4]?.commands).toContainEqual(stopTracking);
	});

	it('reaching the popup ends the crossing', () => {
		const { state, steps } = run([enter(), openTimer(), cross(), enter(T1, 0)]);
		expect(steps[3]?.commands).toContainEqual(stopTracking);
		expect(state).toMatchObject({ kind: 'open', mode: { kind: 'hovering', phase: 'impatient' } });
	});

	it('leaving the corridor starts the close delay', () => {
		const { state, steps } = run([enter(), openTimer(), cross(), leave]);
		expect(steps[3]?.state).toMatchObject({ mode: { kind: 'hovering', phase: 'leaving' } });
		expect(steps[3]?.commands).toContainEqual(stopTracking);
		expect(run([enter(), openTimer(), cross(), leave, closeTimer]).state.kind).toBe('closing');
		expect(state.kind).toBe('open');
	});

	it('records the tracking on a pinned popup, so a program pin is released only outside the corridor', () => {
		const { state, steps } = run([{ type: 'program-open', trigger: T1 }, cross()]);
		expect(steps[1]?.commands).toEqual([track]);
		expect(state).toMatchObject({ kind: 'open', mode: { kind: 'pinned', since: 'program', exit: 'tracked' } });
	});

	it('stops the tracking a pinned popup started when it closes [root-13]', () => {
		const { steps } = run([press(), cross(), { type: 'escape-key' }]);
		expect(steps[1]?.state).toMatchObject({ mode: { kind: 'pinned', exit: 'tracked' } });
		expect(steps[2]?.state.kind).toBe('closing');
		expect(steps[2]?.commands).toContainEqual(stopTracking);
	});

	it('stops the tracking a pinned popup started when the pointer reaches the popup or leaves [root-13]', () => {
		const reached = run([press(), cross(), enter(T1, 0)]);
		expect(reached.state).toMatchObject({ mode: { kind: 'pinned', exit: 'untracked' } });
		expect(reached.steps[2]?.commands).toContainEqual(stopTracking);
		const left = run([press(), cross(), leave]);
		expect(left.state).toMatchObject({ kind: 'open', mode: { kind: 'pinned', exit: 'untracked' } });
		expect(left.steps[2]?.commands).toContainEqual(stopTracking);
	});

	it('keeps tracking the pointer on a pinned popup when focus leaves the trigger, as only the pointer ends it', () => {
		const blur: BrnPopoverEvent = {
			type: 'hover-leave',
			closeDelay: brnMs(0),
			from: { kind: 'trigger', trigger: T1 },
			via: 'focus',
			to: { kind: 'elsewhere' },
		};
		const { state, steps } = run([press(), cross(), blur]);
		expect(state).toMatchObject({ kind: 'open', mode: { kind: 'pinned', since: 'trigger-press', exit: 'tracked' } });
		expect(steps[2]?.commands).not.toContainEqual(stopTracking);
		const left = run([press(), cross(), blur, leave]);
		expect(left.state).toMatchObject({ kind: 'open', mode: { kind: 'pinned', exit: 'untracked' } });
		expect(left.steps[3]?.commands).toContainEqual(stopTracking);
	});

	it('a crossing that the pointer abandons over another trigger ends the tracking', () => {
		const { steps } = run([enter(), openTimer(), cross(), enter(toBrnTriggerId('t2'))]);
		expect(steps[3]?.commands).toContainEqual(stopTracking);
		expect(steps[3]?.state).toMatchObject({ mode: { kind: 'hovering', phase: 'impatient' } });
	});

	it('does not track while closed or while the hover close delay runs', () => {
		expect(run([cross()]).steps[0]?.commands).toEqual([]);
		const { steps } = run([enter(), openTimer(), leave, cross()]);
		expect(steps[3]?.commands).not.toContainEqual(track);
		expect(steps[3]?.state).toMatchObject({ mode: { kind: 'hovering', phase: 'leaving' } });
	});

	it('stops tracking when the popup closes from elsewhere', () => {
		const { steps } = run([enter(), openTimer(), cross(), { type: 'escape-key' }]);
		expect(steps[3]?.state.kind).toBe('closing');
		expect(steps[3]?.commands).toContainEqual(stopTracking);
	});
});

describe('BrnPopover model, the pointer on an overlay opened from within the popup', () => {
	const nested: BrnPopoverEvent = { type: 'hover-nested', from: { kind: 'popup' } };
	const nestedFromTrigger: BrnPopoverEvent = { type: 'hover-nested', from: { kind: 'trigger', trigger: T1 } };
	const leftTrigger: Extract<BrnPopoverEvent, { type: 'hover-leave' }> = {
		type: 'hover-leave',
		closeDelay: brnMs(0),
		from: { kind: 'trigger', trigger: T1 },
		via: 'hover',
	};
	const trackNested = { type: 'track-nested-exit', from: { kind: 'popup' } };
	const aimed: BrnPopoverEvent = {
		type: 'hover-aim',
		zone: 'triangle',
		side: 'bottom',
		sample: { kind: 'seen', x: 1, y: 1, at: 1 },
	};
	const intent: BrnPopoverEvent = { type: 'timer-elapsed', timer: 'hover-intent', trigger: null };

	it('is a state of its own, tracked until the pointer leaves the overlay too', () => {
		const { state, steps } = run([enter(), openTimer(), nested]);
		expect(state).toMatchObject({ kind: 'open', mode: { kind: 'hovering', phase: 'nested', patience: 'impatient' } });
		expect(steps[2]?.commands).toEqual([trackNested]);
		const left = run([enter(), openTimer(), nested, leave, closeTimer]);
		expect(left.steps[3]?.commands).toContainEqual(stopTracking);
		expect(left.state.kind).toBe('closing');
	});

	it('goes back to following the pointer when the pointer returns to the popup', () => {
		const { state, steps } = run([enter(), openTimer(), nested, enter(T1, 0)]);
		expect(steps[3]?.commands).toContainEqual(stopTracking);
		expect(state).toMatchObject({ kind: 'open', mode: { kind: 'hovering', phase: 'impatient' } });
	});

	it('ends the aim on the way to the popup, so that its timer closes nothing', () => {
		const { state, steps } = run([enter(), openTimer(), cross(), aimed, nested, intent]);
		expect(steps[4]?.commands).toContainEqual({ type: 'cancel-timer', timer: 'hover-intent' });
		expect(state).toMatchObject({ kind: 'open', mode: { kind: 'hovering', phase: 'nested' } });
	});

	it('forgets a switch to another trigger that was still waiting', () => {
		const waiting = run([press(), enter(T2)]);
		expect(waiting.state).toMatchObject({ mode: { kind: 'pinned', pendingOpen: { trigger: T2 } } });
		const { state, steps } = run([press(), enter(T2), nested, openTimer(T2)]);
		expect(steps[2]?.commands).toContainEqual({ type: 'cancel-timer', timer: 'hover-open' });
		expect(state).toMatchObject({ owner: { trigger: T1 }, mode: { kind: 'pinned', pendingOpen: null } });
	});

	it('keeps a switch that focus on another trigger asked for', () => {
		const focused: BrnPopoverEvent = { type: 'hover-enter', trigger: T2, delay: 300, via: 'focus', warm: false };
		const { state } = run([{ type: 'program-open', trigger: T1 }, focused, nested]);
		expect(state).toMatchObject({ mode: { kind: 'pinned', pendingOpen: { trigger: T2, via: 'focus' } } });
	});

	it('keeps a program pin when the pointer had come from the popup', () => {
		const { state } = run([{ type: 'program-open', trigger: T1 }, nested, leave]);
		expect(state).toMatchObject({ kind: 'open', mode: { kind: 'pinned', since: 'program', exit: 'untracked' } });
	});

	it('goes on crossing from the trigger when the pointer had come from there, so the leave is one of the trigger', () => {
		const { state, steps } = run([{ type: 'program-open', trigger: T1 }, nestedFromTrigger, cross(), leftTrigger]);
		expect(steps[1]?.commands).toEqual([{ type: 'track-nested-exit', from: { kind: 'trigger', trigger: T1 } }]);
		expect(steps[2]?.commands).toEqual([track]);
		expect(state).toMatchObject({ mode: { kind: 'hovering', phase: 'leaving', returnsTo: 'pinned-by-program' } });
	});

	it('does not take back a leave, so a program pin that focus has released stays released', () => {
		const focusLeft: BrnPopoverEvent = { ...leftTrigger, via: 'focus', to: { kind: 'elsewhere' } };
		const { state, steps } = run([{ type: 'program-open', trigger: T1 }, focusLeft, nested, closeTimer]);
		expect(steps[2]).toMatchObject({ commands: [], request: null });
		expect(state.kind).toBe('closing');
	});

	const focusLeft: BrnPopoverEvent = { ...leftTrigger, via: 'focus', to: { kind: 'elsewhere' } };

	const back = { mode: { kind: 'hovering', phase: 'nested', patience: 'impatient' } };

	const comesBack: BrnPopoverEvent = { type: 'hover-nested', from: { kind: 'page' } };
	const trackReturn = { type: 'track-nested-return' };
	const stopReturn = { type: 'stop-nested-return' };

	it('takes back a leave by the pointer that went from the overlay to the page, when it comes back in time', () => {
		const { state, steps } = run([enter(), openTimer(), nested, leave, comesBack, closeTimer]);
		expect(steps[3]?.state).toMatchObject({ mode: { phase: 'leaving', returnsTo: 'nested' } });
		expect(steps[3]?.commands.slice(-2)).toEqual([stopTracking, trackReturn]);
		expect(steps[4]?.commands).toContainEqual({ type: 'cancel-timer', timer: 'hover-close' });
		expect(steps[4]?.commands.at(-1)).toEqual({ type: 'track-nested-exit', from: { kind: 'page' } });
		expect(state).toMatchObject({ kind: 'open', ...back });
	});

	it('takes back the leave of a pointer that crossed a gap between the popup and the overlay', () => {
		const { state } = run([enter(), openTimer(), leave, comesBack, closeTimer]);
		expect(state).toMatchObject({ kind: 'open', ...back });
	});

	it('takes back the leave of a pointer that had reached the overlay from the trigger', () => {
		const { state } = run([enter(), openTimer(), nestedFromTrigger, cross(), leftTrigger, comesBack, closeTimer]);
		expect(state).toMatchObject({ kind: 'open', ...back });
	});

	it('closes and stops waiting when the pointer that left the overlay does not come back in time', () => {
		const { state, steps } = run([enter(), openTimer(), nested, leave, closeTimer]);
		expect(steps[4]?.commands).toContainEqual(stopReturn);
		expect(state.kind).toBe('closing');
	});

	it('closes when the pointer leaves the overlay again after it came back', () => {
		const { state } = run([enter(), openTimer(), nested, leave, comesBack, leave, closeTimer]);
		expect(state.kind).toBe('closing');
	});

	it('does not start the close delay again while the pointer stays away', () => {
		const { steps } = run([enter(), openTimer(), nested, leave, leave]);
		expect(steps[4]?.commands).toEqual([{ type: 'cancel-timer', timer: 'hover-open' }]);
		expect(steps[4]?.state).toEqual(steps[3]?.state);
	});

	it('does not take back a leave by focus, as focus has left the trigger for good', () => {
		const { state, steps } = run([enter(), openTimer(), focusLeft, nested, closeTimer]);
		expect(steps[3]).toMatchObject({ commands: [], request: null });
		expect(state.kind).toBe('closing');
	});

	it('gives up the return to the overlay once focus leaves the trigger too', () => {
		const { state, steps } = run([enter(), openTimer(), nested, leave, focusLeft, comesBack, closeTimer]);
		expect(steps[4]?.commands).toContainEqual(stopReturn);
		expect(steps[5]).toMatchObject({ commands: [], request: null });
		expect(state.kind).toBe('closing');
	});

	it('lets a press close it as after any new hover, once the patient click timer has passed', () => {
		const early = run([enter(), openTimer(), nested, leave, comesBack, press()]);
		expect(early.state).toMatchObject({ kind: 'open', mode: { kind: 'pinned', since: 'early-click' } });
		const late = run([enter(), openTimer(), nested, leave, comesBack, patient, press()]);
		expect(late.steps[4]?.commands).toContainEqual(expect.objectContaining({ timer: 'patient-click' }));
		expect(late.state).toMatchObject({ kind: 'closing', reason: 'trigger-press' });
	});
});
