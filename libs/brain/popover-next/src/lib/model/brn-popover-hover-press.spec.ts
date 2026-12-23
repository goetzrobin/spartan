import { brnMs } from '@spartan-ng/brain/core';
import { brnPopoverTriggerStatus } from './brn-popover-derived';
import type { BrnPopoverContext, BrnPopoverEvent, BrnPopoverState, BrnPopoverStep } from './brn-popover-model';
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

describe('BrnPopover model, presses on a hover trigger', () => {
	it('a press inside a hover-opened popup keeps it open without marking the trigger pressed', () => {
		const { state } = run([enter(), openTimer(), { type: 'popup-press' }]);
		expect(state).toMatchObject({ kind: 'open', mode: { kind: 'pinned', since: 'popup-press' } });
		expect(brnPopoverTriggerStatus(state, T1)).toBe('open');
	});

	it('a press inside a hover-opened popup keeps hovering when the popup press keeps hover, so leaving closes it', () => {
		const hovering: BrnPopoverContext = { ...context, popupPress: 'keeps-hover' };
		let state = initialBrnPopoverState(false, hovering);
		const steps: BrnPopoverStep[] = [];
		for (const event of [enter(), openTimer(), { type: 'popup-press' } as const, leave, closeTimer]) {
			const step = nextBrnPopoverState(state, event, hovering);
			steps.push(step);
			state = step.state;
		}
		expect(steps[2]).toEqual({ state: steps[1]?.state, commands: [], request: null });
		expect(state.kind).toBe('closing');
	});

	it('a patient click closes, and leaving afterwards changes nothing [trigger-12]', () => {
		const { state, steps } = run([enter(), openTimer(), patient, press(), leave]);
		expect(steps[3]?.state).toMatchObject({ kind: 'closing', reason: 'trigger-press' });
		expect(state.kind).toBe('closing');
	});

	it('an impatient click sticks, and leaving does not close it [trigger-13]', () => {
		const { state, steps } = run([enter(), openTimer(), press(), leave, closeTimer, patient]);
		expect(steps[2]?.request).toBeNull();
		expect(steps[2]?.commands).toContainEqual({ type: 'cancel-timer', timer: 'patient-click' });
		expect(state).toMatchObject({ kind: 'open', mode: { kind: 'pinned', since: 'early-click' } });
	});

	it('a click before the hover delay opens by press and sticks [trigger-14]', () => {
		const { state, steps } = run([enter(), press(), leave, closeTimer, openTimer()]);
		expect(steps[1]?.commands[0]).toEqual({ type: 'cancel-timer', timer: 'hover-open' });
		expect(state).toMatchObject({
			kind: 'open',
			owner: { gesture: { kind: 'press', input: 'mouse', action: 'activate' } },
			mode: { kind: 'pinned', since: 'trigger-press' },
		});
	});

	it('re-hovering, then clicking within the threshold keeps it open [trigger-15]', () => {
		const { state, steps } = run([enter(), openTimer(), patient, leave, enter(), press()]);
		expect(steps[4]?.commands).toContainEqual({ type: 'cancel-timer', timer: 'hover-close' });
		expect(steps[4]?.commands).toContainEqual(expect.objectContaining({ type: 'start-timer', timer: 'patient-click' }));
		expect(state).toMatchObject({ kind: 'open', mode: { kind: 'pinned', since: 'early-click' } });
	});
});

describe('BrnPopover model, trigger style hooks', () => {
	it('a click open marks the trigger pressed [trigger-8]', () => {
		expect(brnPopoverTriggerStatus(run([press()]).state, T1)).toBe('pressed');
	});

	it('a hover open marks the trigger hovered, not pressed [trigger-9]', () => {
		expect(brnPopoverTriggerStatus(run([enter(), openTimer()]).state, T1)).toBe('hovered');
	});

	it('hover then click with delay 0 keeps it open and marks the trigger pressed [trigger-10]', () => {
		expect(brnPopoverTriggerStatus(run([enter(T1, 0), openTimer(), press()]).state, T1)).toBe('pressed');
	});

	it('hover then click before the delay opens it pressed [trigger-11]', () => {
		expect(brnPopoverTriggerStatus(run([enter(), press()]).state, T1)).toBe('pressed');
	});

	it('marks only the owning trigger', () => {
		expect(brnPopoverTriggerStatus(run([press()]).state, T2)).toBe('inactive');
		expect(brnPopoverTriggerStatus(run([]).state, T1)).toBe('inactive');
	});
});

describe('BrnPopover model, hovering a sibling trigger', () => {
	it('keeps ownership on a tapped trigger when a sibling is hovered [trigger-6]', () => {
		const { state, steps } = run([press(T1, 'touch'), enter(T2, 0), openTimer(T2)]);
		expect(steps[1]?.commands).toEqual([]);
		expect(state).toMatchObject({
			kind: 'open',
			owner: { trigger: T1, gesture: { kind: 'press', input: 'touch', action: 'activate' } },
		});
	});

	it('hands ownership to a hovered sibling when opened by mouse [trigger-7]', () => {
		const { state, steps } = run([press(T1), enter(T2, 0)]);
		expect(steps[1]?.request).toEqual({ open: true, reason: 'trigger-hover', trigger: T2 });
		expect(steps[1]?.commands).toContainEqual({ type: 'start-positioning', anchor: T2 });
		expect(state).toMatchObject({
			kind: 'open',
			owner: { trigger: T2, gesture: { kind: 'hover', via: 'hover' } },
			switchedFrom: T1,
		});
	});

	it('waits for the delay of a sibling hovered after a press, and hands over when it ends', () => {
		const { steps } = run([press(T1), enter(T2, 100), openTimer(T2)]);
		expect(steps[1]?.request).toBeNull();
		expect(steps[1]?.commands).toEqual([{ type: 'start-timer', timer: 'hover-open', ms: 100, trigger: T2 }]);
		expect(steps[2]?.request).toEqual({ open: true, reason: 'trigger-hover', trigger: T2 });
	});

	it('keeps a popover that the program opened without a trigger when a trigger is hovered', () => {
		const { state, steps } = run([{ type: 'program-open', trigger: null }, enter(T2, 0)]);
		expect(steps[1]?.request).toBeNull();
		expect(steps[1]?.commands).toEqual([]);
		expect(state).toMatchObject({ kind: 'open', owner: { kind: 'program', trigger: null } });
	});

	it('cancels the hand-over when the pointer leaves the sibling first', () => {
		const { state } = run([press(T1), enter(T2, 100), leave, openTimer(T2)]);
		expect(state).toMatchObject({ kind: 'open', owner: { trigger: T1 } });
	});
});

describe('BrnPopover model, focus while hover-opened', () => {
	it('leaves Tab and Shift+Tab from the trigger to the page and stays open [trigger-16-17]', () => {
		for (const guard of ['after-trigger', 'before-trigger'] as const) {
			const { state, steps } = run([enter(), openTimer(), { type: 'focus-guard', guard }, { type: 'focus-out' }]);
			expect(steps[2]?.commands).toEqual([]);
			expect(state.kind).toBe('open');
		}
	});

	it('closes on focus out once a press made it stick', () => {
		const { state } = run([enter(), openTimer(), press(), { type: 'focus-out' }]);
		expect(state.kind).toBe('closing');
	});
});
