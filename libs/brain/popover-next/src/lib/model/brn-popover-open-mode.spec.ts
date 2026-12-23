import { brnMs } from '@spartan-ng/brain/core';
import { brnDefaultContext } from './brn-popover-context';
import { brnPopoverTriggerStatus } from './brn-popover-derived';
import type {
	BrnHoverVia,
	BrnPopoverContext,
	BrnPopoverEvent,
	BrnPopoverState,
	BrnPopoverStep,
} from './brn-popover-model';
import { toBrnTriggerId } from './brn-popover-model';
import { initialBrnPopoverState, nextBrnPopoverState } from './brn-popover-transition';

const T1 = toBrnTriggerId('t1');
const T2 = toBrnTriggerId('t2');

const plain = brnDefaultContext(false);
const blocking: BrnPopoverContext = { ...plain, modal: true };
const dialog: BrnPopoverContext = { ...plain, modal: true, closePart: true };
const trapping: BrnPopoverContext = { ...plain, modal: 'trap-focus' };

const enter = (trigger = T1, via: BrnHoverVia = 'hover'): BrnPopoverEvent => ({
	type: 'hover-enter',
	trigger,
	delay: 100,
	via,
	warm: false,
});
const openTimer = (trigger = T1): BrnPopoverEvent => ({ type: 'timer-elapsed', timer: 'hover-open', trigger });
const press = (trigger = T1, input: 'mouse' | 'keyboard' = 'mouse'): BrnPopoverEvent => ({
	type: 'trigger-press',
	trigger,
	input,
	action: 'activate',
	release: 'consumed',
});
const leave: BrnPopoverEvent = { type: 'hover-leave', closeDelay: brnMs(50), from: { kind: 'popup' }, via: 'hover' };
const leaveTrigger: BrnPopoverEvent = {
	type: 'hover-leave',
	closeDelay: brnMs(50),
	from: { kind: 'trigger', trigger: T1 },
	via: 'hover',
};
const closeTimer: BrnPopoverEvent = { type: 'timer-elapsed', timer: 'hover-close', trigger: null };
const patient: BrnPopoverEvent = { type: 'timer-elapsed', timer: 'patient-click', trigger: null };
const popupPress: BrnPopoverEvent = { type: 'popup-press' };
const focusOut: BrnPopoverEvent = { type: 'focus-out' };
const closeParts: BrnPopoverEvent = { type: 'close-parts-changed' };
const programOpen = (trigger: typeof T1 | null = null): BrnPopoverEvent => ({ type: 'program-open', trigger });
const guard = (at: 'before-popup' | 'after-popup' | 'after-trigger' | 'before-trigger'): BrnPopoverEvent => ({
	type: 'focus-guard',
	guard: at,
});

type Turn = BrnPopoverEvent | readonly [BrnPopoverEvent, BrnPopoverContext];

function run(context: BrnPopoverContext, turns: readonly Turn[]): { state: BrnPopoverState; steps: BrnPopoverStep[] } {
	let state = initialBrnPopoverState(false, context);
	const steps: BrnPopoverStep[] = [];
	for (const turn of turns) {
		const [event, turnContext] = 'type' in turn ? [turn, context] : turn;
		const step = nextBrnPopoverState(state, event, turnContext);
		steps.push(step);
		state = step.state;
	}
	return { state, steps };
}

const types = (step: BrnPopoverStep | undefined): string[] => step?.commands.map((command) => command.type) ?? [];
const last = (steps: BrnPopoverStep[]): BrnPopoverStep | undefined => steps[steps.length - 1];

describe('BrnPopover model, how an open popover got pinned', () => {
	it('a press on the trigger of a hover open marks it pressed, a press in the popup marks it open', () => {
		expect(brnPopoverTriggerStatus(run(plain, [enter(), openTimer(), press()]).state, T1)).toBe('pressed');
		expect(brnPopoverTriggerStatus(run(plain, [enter(), openTimer(), popupPress]).state, T1)).toBe('open');
	});

	it('keeps how it was pinned when the program takes the popover over', () => {
		const rename: BrnPopoverEvent = { type: 'trigger-id-input', target: { kind: 'mounted', trigger: T2 } };
		expect(brnPopoverTriggerStatus(run(plain, [enter(), openTimer(), press(), rename]).state, T2)).toBe('pressed');
		expect(brnPopoverTriggerStatus(run(plain, [enter(), openTimer(), popupPress, rename]).state, T2)).toBe('open');
		expect(brnPopoverTriggerStatus(run(plain, [press(), rename]).state, T2)).toBe('pressed');
		expect(brnPopoverTriggerStatus(run(plain, [programOpen(T1), rename]).state, T2)).toBe('open');
	});

	it('a second press on the trigger closes, whichever way it was pinned', () => {
		for (const pin of [[press()], [enter(), openTimer(), press()], [enter(), openTimer(), popupPress]]) {
			const { state, steps } = run(plain, [...pin, press()]);
			expect(state).toMatchObject({ kind: 'closing', reason: 'trigger-press' });
			expect(last(steps)?.request).toEqual({ open: false, reason: 'trigger-press', trigger: T1 });
		}
	});

	it('a press in the popup of a pinned popover changes nothing', () => {
		const { steps } = run(blocking, [press(), popupPress]);
		expect(steps[1]?.state).toBe(steps[0]?.state);
		expect(steps[1]?.commands).toEqual([]);
	});

	it('a press in the popup of a hover open blocks the page as a click on the trigger does, without an input', () => {
		const { steps } = run(dialog, [enter(), openTimer(), popupPress]);
		expect(steps[2]?.commands).toEqual([
			{ type: 'cancel-timer', timer: 'hover-close' },
			{ type: 'cancel-timer', timer: 'patient-click' },
			{ type: 'lock-scroll', when: 'immediate' },
			{ type: 'show-backdrop', cutout: T1 },
			{ type: 'make-outside-inert' },
			{ type: 'cancel-timer', timer: 'hover-close' },
			{ type: 'cancel-timer', timer: 'patient-click' },
		]);
	});
});

describe('BrnPopover model, leaving the trigger of a pinned popover', () => {
	it('starts the close timer and unblocks the page when a program opened it', () => {
		const { steps } = run(dialog, [programOpen(T1), leaveTrigger]);
		expect(steps[1]?.commands).toEqual([
			{ type: 'cancel-timer', timer: 'hover-open' },
			{ type: 'unlock-scroll' },
			{ type: 'hide-backdrop' },
			{ type: 'restore-outside' },
			{ type: 'start-timer', timer: 'hover-close', ms: 50, trigger: null },
		]);
		expect(brnPopoverTriggerStatus(steps[1]?.state ?? { kind: 'destroyed' }, T1)).toBe('hovered');
	});

	it('then closes with the hover reason of a program owner when the timer elapses', () => {
		const { state, steps } = run(dialog, [programOpen(T1), leaveTrigger, closeTimer]);
		expect(state).toMatchObject({ kind: 'closing', reason: 'trigger-hover' });
		expect(types(steps[2])).toEqual([
			'leave-tree',
			'cancel-focus-frame',
			'cancel-timer',
			'cancel-timer',
			'owner-changed',
		]);
	});

	it('or pins it again, blocking the page without an input, when the pointer comes back', () => {
		const { state, steps } = run(dialog, [programOpen(T1), leaveTrigger, enter()]);
		expect(steps[2]?.commands).toEqual([
			{ type: 'cancel-timer', timer: 'hover-close' },
			{ type: 'lock-scroll', when: 'immediate' },
			{ type: 'show-backdrop', cutout: T1 },
			{ type: 'make-outside-inert' },
			{ type: 'cancel-timer', timer: 'hover-close' },
			{ type: 'cancel-timer', timer: 'patient-click' },
		]);
		expect(brnPopoverTriggerStatus(state, T1)).toBe('open');
	});

	it('only cancels a pending hand-over when the leave is not from its trigger', () => {
		const { steps } = run(dialog, [programOpen(T1), leave]);
		expect(steps[1]?.commands).toEqual([{ type: 'cancel-timer', timer: 'hover-open' }]);
		expect(brnPopoverTriggerStatus(steps[1]?.state ?? { kind: 'destroyed' }, T1)).toBe('open');
	});

	it('only cancels a pending hand-over when a press opened it', () => {
		const { steps } = run(dialog, [press(), leaveTrigger]);
		expect(steps[1]?.commands).toEqual([{ type: 'cancel-timer', timer: 'hover-open' }]);
	});

	it('only cancels a pending hand-over when a press pinned a hover open, even under a program owner', () => {
		const rename: BrnPopoverEvent = { type: 'trigger-id-input', target: { kind: 'mounted', trigger: T2 } };
		for (const pin of [press(), popupPress]) {
			const { state, steps } = run(dialog, [enter(), openTimer(), pin, rename, leaveTrigger]);
			expect(last(steps)?.commands).toEqual([{ type: 'cancel-timer', timer: 'hover-open' }]);
			expect(state.kind).toBe('open');
		}
	});

	it('a hover open that lost its trigger owner keeps following the pointer when it comes back while leaving', () => {
		const rename: BrnPopoverEvent = { type: 'trigger-id-input', target: { kind: 'mounted', trigger: T2 } };
		const { state, steps } = run(blocking, [enter(), openTimer(), rename, leave, enter(T2)]);
		expect(types(last(steps))).toEqual(['cancel-timer', 'start-timer', 'stop-nested-return']);
		expect(state).toMatchObject({ owner: { kind: 'program' }, mode: { kind: 'hovering', phase: 'impatient' } });
	});
});

describe('BrnPopover model, switching between hover and pinned', () => {
	it('a hovered sibling takes a pinned popover over and unblocks the page', () => {
		const { state, steps } = run(dialog, [press(), enter(T2), openTimer(T2)]);
		expect(steps[2]?.commands).toEqual([
			{ type: 'unlock-scroll' },
			{ type: 'hide-backdrop' },
			{ type: 'restore-outside' },
			{ type: 'cancel-timer', timer: 'hover-open' },
			{ type: 'cancel-timer', timer: 'hover-close' },
			{ type: 'start-positioning', anchor: T2 },
			{ type: 'start-timer', timer: 'patient-click', ms: 500, trigger: null },
			{ type: 'owner-changed', change: { kind: 'moved', from: T1, to: T2 } },
		]);
		expect(brnPopoverTriggerStatus(state, T2)).toBe('hovered');
	});

	it('a focused sibling takes it over with the focus reason', () => {
		const { state, steps } = run(plain, [press(), enter(T2, 'focus'), openTimer(T2)]);
		expect(steps[2]?.request).toEqual({ open: true, reason: 'trigger-focus', trigger: T2 });
		expect(state).toMatchObject({
			kind: 'open',
			owner: { kind: 'trigger', trigger: T2, gesture: { kind: 'hover', via: 'focus' } },
		});
	});

	it('a later hover of the sibling replaces the remembered focus', () => {
		const { steps } = run(plain, [press(), enter(T2, 'focus'), enter(T2, 'hover'), openTimer(T2)]);
		expect(steps[3]?.request).toEqual({ open: true, reason: 'trigger-hover', trigger: T2 });
	});

	it('a closed popover opens with the focus reason when the pending trigger was focused', () => {
		const { state, steps } = run(plain, [enter(T1, 'focus'), openTimer()]);
		expect(steps[1]?.request).toEqual({ open: true, reason: 'trigger-focus', trigger: T1 });
		expect(state).toMatchObject({ kind: 'open', owner: { gesture: { kind: 'hover', via: 'focus' } } });
	});

	it('a hover open switches to a hovered sibling at once and pends nothing', () => {
		const { state, steps } = run(plain, [enter(), openTimer(), enter(T2), openTimer(T2)]);
		expect(steps[2]?.request).toEqual({ open: true, reason: 'trigger-hover', trigger: T2 });
		expect(steps[3]?.state).toBe(steps[2]?.state);
		expect(brnPopoverTriggerStatus(state, T2)).toBe('hovered');
	});

	it('a press on another trigger while hover open moves the owner and pins it there', () => {
		const { state, steps } = run(blocking, [enter(), openTimer(), press(T2, 'keyboard')]);
		expect(steps[2]?.commands).toEqual([
			{ type: 'start-positioning', anchor: T2 },
			{ type: 'lock-scroll', when: 'immediate' },
			{ type: 'show-backdrop', cutout: T2 },
			{ type: 'cancel-timer', timer: 'hover-close' },
			{ type: 'cancel-timer', timer: 'patient-click' },
			{ type: 'owner-changed', change: { kind: 'moved', from: T1, to: T2 } },
		]);
		expect(state).toMatchObject({
			kind: 'open',
			owner: { kind: 'trigger', trigger: T2, gesture: { kind: 'press', input: 'keyboard', action: 'activate' } },
			mode: { kind: 'pinned', since: 'trigger-press' },
		});
		expect(brnPopoverTriggerStatus(state, T2)).toBe('pressed');
		expect(nextBrnPopoverState(state, leave, blocking).state).toMatchObject({ kind: 'open', mode: { kind: 'pinned' } });
	});

	it('a press on another trigger moves a program pin to that trigger, so leaving it no longer closes', () => {
		const { state } = run(plain, [programOpen(T1), press(T2)]);
		expect(state).toMatchObject({ mode: { kind: 'pinned', since: 'trigger-press' } });
		expect(nextBrnPopoverState(state, leaveTrigger, plain).state).toMatchObject({ mode: { kind: 'pinned' } });
	});

	it('a pin made by the user survives a move to the program, and leaving the new trigger does not close it', () => {
		const removed: BrnPopoverEvent = { type: 'trigger-removed', trigger: T1 };
		const rename: BrnPopoverEvent = { type: 'trigger-id-input', target: { kind: 'mounted', trigger: T2 } };
		expect(run(plain, [press(), removed]).state).toMatchObject({
			owner: { kind: 'program', removed: T1 },
			mode: { kind: 'pinned', since: 'trigger-press' },
		});
		for (const pin of [[press()], [enter(), openTimer(), press()], [enter(), openTimer(), popupPress]]) {
			const moved = run(plain, [...pin, rename, leaveTrigger]).state;
			expect(moved).toMatchObject({ kind: 'open', owner: { kind: 'program' }, mode: { kind: 'pinned' } });
		}
	});

	it('a press on the trigger while a program pin is leaving pins it to that trigger', () => {
		const leaving = run(plain, [programOpen(T1), leaveTrigger]).state;
		expect(nextBrnPopoverState(leaving, press(), plain).state).toMatchObject({
			owner: { kind: 'trigger', trigger: T1 },
			mode: { kind: 'pinned', since: 'trigger-press' },
		});
	});

	it('remembers where a leaving phase returns to', () => {
		const fromHover = run(plain, [enter(), openTimer(), leave]).state;
		expect(fromHover).toMatchObject({ mode: { kind: 'hovering', phase: 'leaving', returnsTo: 'nested' } });
		expect(nextBrnPopoverState(fromHover, enter(), plain).state).toMatchObject({
			mode: { kind: 'hovering', phase: 'impatient' },
		});
		const fromProgram = run(plain, [programOpen(T1), leaveTrigger]).state;
		expect(fromProgram).toMatchObject({ mode: { kind: 'hovering', phase: 'leaving', returnsTo: 'pinned-by-program' } });
		expect(nextBrnPopoverState(fromProgram, enter(), plain).state).toMatchObject({
			mode: { kind: 'pinned', since: 'program' },
		});
	});

	it('a program move pins a hover open and blocks the page without an input', () => {
		const { state, steps } = run(dialog, [enter(), openTimer(), programOpen(T2)]);
		expect(steps[2]?.commands).toEqual([
			{ type: 'start-positioning', anchor: T2 },
			{ type: 'lock-scroll', when: 'immediate' },
			{ type: 'show-backdrop', cutout: T2 },
			{ type: 'make-outside-inert' },
			{ type: 'cancel-timer', timer: 'hover-close' },
			{ type: 'cancel-timer', timer: 'patient-click' },
			{ type: 'owner-changed', change: { kind: 'moved', from: T1, to: T2 } },
		]);
		expect(brnPopoverTriggerStatus(state, T2)).toBe('open');
	});

	it('a program move of a pinned popover only repositions, and forgets a pending hand-over', () => {
		const { state, steps } = run(dialog, [press(), enter(T2), programOpen(T2), openTimer(T2)]);
		expect(steps[2]?.commands).toEqual([
			{ type: 'start-positioning', anchor: T2 },
			{ type: 'owner-changed', change: { kind: 'moved', from: T1, to: T2 } },
		]);
		expect(steps[3]?.commands).toEqual([]);
		expect(brnPopoverTriggerStatus(state, T2)).toBe('open');
	});

	it('a program move of a popover pinned by a press on its hover trigger marks the new trigger open', () => {
		const { state } = run(plain, [enter(), openTimer(), press(), programOpen(T2)]);
		expect(brnPopoverTriggerStatus(state, T2)).toBe('open');
	});

	it('an impatient or leaving press pins, a patient press closes', () => {
		expect(run(plain, [enter(), openTimer(), press()]).state.kind).toBe('open');
		expect(run(plain, [enter(), openTimer(), leave, press()]).state.kind).toBe('open');
		expect(run(plain, [enter(), openTimer(), patient, leave, press()]).state.kind).toBe('open');
		expect(run(plain, [enter(), openTimer(), patient, press()]).state.kind).toBe('closing');
	});
});

describe('BrnPopover model, focus in each open mode', () => {
	it('a pinned popover closes on focus out unless it traps focus', () => {
		expect(run(plain, [press(), focusOut]).state.kind).toBe('closing');
		expect(run(blocking, [press(), focusOut]).state.kind).toBe('closing');
		expect(run(dialog, [press(), focusOut]).state.kind).toBe('open');
		expect(run(trapping, [press(), focusOut]).state.kind).toBe('open');
	});

	it('a hover open stays on focus out, and closes on it once pinned without a trap', () => {
		expect(run(plain, [enter(), openTimer(), focusOut]).state.kind).toBe('open');
		expect(run(trapping, [enter(), openTimer(), focusOut]).state.kind).toBe('open');
		expect(run(plain, [enter(), openTimer(), popupPress, focusOut]).state.kind).toBe('closing');
		expect(run(trapping, [enter(), openTimer(), popupPress, focusOut]).state.kind).toBe('open');
	});

	it('a hover open with a focus trap wraps Tab at the popup edges though the page is not inert', () => {
		const { steps } = run(trapping, [enter(), openTimer(), guard('before-popup'), guard('after-popup')]);
		expect(types(steps[1])).not.toContain('make-outside-inert');
		expect(steps[2]?.commands).toEqual([
			{ type: 'focus', target: 'popup-last', when: 'always', trigger: null, source: { kind: 'tab' } },
		]);
		expect(steps[3]?.commands).toEqual([
			{ type: 'focus', target: 'popup-first', when: 'always', trigger: null, source: { kind: 'tab' } },
		]);
	});

	it('a hover open without a trap returns focus to the trigger before the popup and closes after it', () => {
		const { state, steps } = run(plain, [enter(), openTimer(), guard('before-popup'), guard('after-popup')]);
		expect(steps[2]?.commands).toEqual([
			{ type: 'focus', target: 'trigger', when: 'always', trigger: T1, source: { kind: 'tab' }, ring: 'browser' },
		]);
		expect(state).toMatchObject({ kind: 'closing', reason: 'focus-out' });
		expect(steps[3]?.commands[2]).toEqual({
			type: 'focus',
			target: 'after-trigger',
			when: 'always',
			trigger: T1,
			source: { kind: 'trigger', gesture: { kind: 'hover', via: 'hover', warm: false } },
		});
	});

	it('a pinned popover moves focus into the popup after the trigger and closes before it', () => {
		const { steps } = run(dialog, [press(), guard('after-trigger'), guard('before-trigger')]);
		expect(steps[1]?.commands).toEqual([
			{
				type: 'focus',
				target: 'popup-first',
				when: 'always',
				trigger: null,
				source: { kind: 'tab' },
			},
		]);
		expect(steps[2]?.state).toMatchObject({ kind: 'closing', reason: 'focus-out' });
		expect(types(steps[2])).toEqual([
			'leave-tree',
			'cancel-focus-frame',
			'unlock-scroll',
			'hide-backdrop',
			'restore-outside',
			'focus',
			'owner-changed',
		]);
	});
});

describe('BrnPopover model, close parts that come and go while open', () => {
	it('a pinned modal popover makes the page inert when a close part arrives and restores it when it leaves', () => {
		const { steps } = run(blocking, [press(), [closeParts, dialog], [focusOut, dialog], closeParts, focusOut]);
		expect(types(steps[0])).not.toContain('make-outside-inert');
		expect(steps[1]?.commands).toEqual([{ type: 'make-outside-inert' }]);
		expect(steps[2]?.state.kind).toBe('open');
		expect(steps[3]?.commands).toEqual([{ type: 'restore-outside' }]);
		expect(steps[4]?.state.kind).toBe('closing');
		expect(types(steps[4])).toEqual([
			'leave-tree',
			'cancel-focus-frame',
			'unlock-scroll',
			'hide-backdrop',
			'owner-changed',
		]);
	});

	it('a pinned popover that is not modal asks to restore the page on every change', () => {
		const { steps } = run(plain, [press(), closeParts]);
		expect(steps[1]?.commands).toEqual([{ type: 'restore-outside' }]);
	});

	it('a hover open runs nothing, and traps focus by the parts it has when it is pinned', () => {
		const { steps } = run(blocking, [enter(), openTimer(), [closeParts, dialog], [guard('before-popup'), dialog]]);
		expect(steps[2]?.commands).toEqual([]);
		expect(steps[3]?.commands).toEqual([
			{ type: 'focus', target: 'popup-last', when: 'always', trigger: null, source: { kind: 'tab' } },
		]);
		const pinned = nextBrnPopoverState(steps[3]?.state ?? { kind: 'destroyed' }, popupPress, dialog);
		expect(types(pinned)).toContain('make-outside-inert');
	});

	it('closed and closing popovers ignore it', () => {
		expect(run(dialog, [closeParts]).steps[0]?.commands).toEqual([]);
		expect(run(dialog, [press(), { type: 'escape-key' }, closeParts]).steps[2]?.commands).toEqual([]);
	});
});

describe('BrnPopover model, a modal setting that changes while open', () => {
	const escape: BrnPopoverEvent = { type: 'escape-key' };

	it('a modal popover stays modal: focus out is ignored and the close unblocks the page it blocked', () => {
		const { steps } = run(dialog, [press(), [focusOut, plain], [guard('after-popup'), plain], [escape, plain]]);
		expect(steps[1]?.state).toBe(steps[0]?.state);
		expect(steps[2]?.commands).toEqual([
			{ type: 'focus', target: 'popup-first', when: 'always', trigger: null, source: { kind: 'tab' } },
		]);
		expect(steps[3]?.state).toMatchObject({ kind: 'closing', reason: 'escape-key' });
		expect(types(steps[3])).toEqual([
			'leave-tree',
			'cancel-focus-frame',
			'unlock-scroll',
			'hide-backdrop',
			'restore-outside',
			'focus',
			'owner-changed',
		]);
	});

	it('a focus trap stays a trap and is released when it closes', () => {
		const { steps } = run(trapping, [
			press(),
			[focusOut, blocking],
			[{ type: 'close-press', reason: 'close-press' }, blocking],
		]);
		expect(steps[1]?.state).toBe(steps[0]?.state);
		expect(types(steps[2])).toEqual(['leave-tree', 'cancel-focus-frame', 'restore-outside', 'focus', 'owner-changed']);
	});

	it('a popover that was not modal stays free: focus out closes it and nothing is unblocked', () => {
		const { steps } = run(plain, [press(), [focusOut, dialog]]);
		expect(steps[1]?.state).toMatchObject({ kind: 'closing', reason: 'focus-out' });
		expect(types(steps[1])).toEqual(['leave-tree', 'cancel-focus-frame', 'owner-changed']);
	});

	it('teardown and a hand-over to a hovered sibling undo what the open blocked, not the new value', () => {
		const destroyed = run(dialog, [press(), [{ type: 'destroyed' }, plain]]);
		expect(types(destroyed.steps[1])).toEqual([
			'leave-tree',
			'cancel-focus-frame',
			'unlock-scroll',
			'hide-backdrop',
			'restore-outside',
			'stop-positioning',
			'unmount-view',
			'owner-changed',
		]);
		const handed = run(dialog, [press(), [enter(T2), plain], [openTimer(T2), plain]]);
		expect(types(handed.steps[2]).slice(0, 3)).toEqual(['unlock-scroll', 'hide-backdrop', 'restore-outside']);
	});

	it('a hover open is pinned with the setting it opened with', () => {
		const opened = run(dialog, [enter(), openTimer(), [popupPress, plain]]);
		expect(types(opened.steps[2])).toEqual(
			expect.arrayContaining(['lock-scroll', 'show-backdrop', 'make-outside-inert']),
		);
		const free = run(plain, [enter(), openTimer(), [press(), dialog], [guard('before-popup'), dialog]]);
		expect(types(free.steps[2])).toEqual(['cancel-timer', 'cancel-timer', 'cancel-timer', 'cancel-timer']);
		expect(free.steps[3]?.commands).toEqual([
			{ type: 'focus', target: 'trigger', when: 'always', trigger: T1, source: { kind: 'tab' }, ring: 'browser' },
		]);
	});

	it('the new setting applies at the next open, also when it reopens while closing', () => {
		const next = run(dialog, [press(), [escape, plain], [{ type: 'exit-finished' }, plain], [press(), plain]]);
		expect(types(next.steps[3])).toEqual([
			'remember-focus',
			'mount-view',
			'start-positioning',
			'withdraw-owed-focus',
			'enter-tree',
			'focus',
			'owner-changed',
		]);
		const reopened = run(plain, [press(), [escape, dialog], [press(), dialog]]);
		expect(types(reopened.steps[2])).toEqual([
			'withdraw-owed-focus',
			'enter-tree',
			'lock-scroll',
			'show-backdrop',
			'make-outside-inert',
			'focus',
			'owner-changed',
		]);
	});

	it('close parts still decide the trap of a popover that opened modal, and never of one that did not', () => {
		const modal = run(blocking, [press(), [closeParts, { ...plain, closePart: true }], [focusOut, plain]]);
		expect(modal.steps[1]?.commands).toEqual([{ type: 'make-outside-inert' }]);
		expect(modal.steps[2]?.state.kind).toBe('open');
		const free = run(plain, [press(), [closeParts, dialog], [focusOut, dialog]]);
		expect(free.steps[1]?.commands).toEqual([{ type: 'restore-outside' }]);
		expect(free.steps[2]?.state.kind).toBe('closing');
		const trapped = run(trapping, [
			press(),
			[closeParts, plain],
			[closeParts, { ...plain, closePart: true }],
			[focusOut, plain],
		]);
		expect(trapped.steps[1]?.commands).toEqual([{ type: 'make-outside-inert' }]);
		expect(trapped.steps[2]?.commands).toEqual([{ type: 'make-outside-inert' }]);
		expect(trapped.steps[3]?.state.kind).toBe('open');
	});
});

describe('BrnPopover model, the mode an open popover is in', () => {
	it('records the modal setting and the close parts when it opens, in either mode', () => {
		const opened = (context: BrnPopoverContext, hover: boolean): unknown =>
			run(context, hover ? [enter(), openTimer()] : [press()]).state;
		for (const hover of [false, true]) {
			expect(opened(plain, hover)).toMatchObject({ modality: { focus: 'free', modal: false } });
			expect(opened(blocking, hover)).toMatchObject({ modality: { focus: 'free', modal: true } });
			expect(opened(dialog, hover)).toMatchObject({ modality: { focus: 'trapped', modal: true } });
			expect(opened(trapping, hover)).toMatchObject({ modality: { focus: 'trapped', modal: 'trap-focus' } });
		}
	});

	it('is pinned by a trigger press, by the program, by an early click on its hover trigger, or by a press in its popup', () => {
		expect(run(plain, [press()]).state).toMatchObject({ mode: { kind: 'pinned', since: 'trigger-press' } });
		expect(run(plain, [programOpen(T1)]).state).toMatchObject({ mode: { kind: 'pinned', since: 'program' } });
		expect(run(plain, [enter(), openTimer(), press()]).state).toMatchObject({
			mode: { kind: 'pinned', since: 'early-click' },
		});
		expect(run(plain, [enter(), openTimer(), popupPress]).state).toMatchObject({
			mode: { kind: 'pinned', since: 'popup-press' },
		});
	});

	it('keeps the pending open of another trigger only while pinned', () => {
		const pending = run(plain, [press(), enter(T2, 'focus')]).state;
		expect(pending).toMatchObject({ mode: { kind: 'pinned', pendingOpen: { trigger: T2, via: 'focus' } } });
		const left = nextBrnPopoverState(pending, leave, plain).state;
		expect(left).toMatchObject({ mode: { kind: 'pinned', pendingOpen: null } });
		const handed = nextBrnPopoverState(pending, openTimer(T2), plain).state;
		expect(handed).toMatchObject({ mode: { kind: 'hovering', phase: 'impatient' } });
	});

	it('when controlled, asks to hand over and forgets the pending open whose timer elapsed', () => {
		const pending = run(plain, [press(), enter(T2)]).state;
		const step = nextBrnPopoverState(pending, openTimer(T2), { ...plain, controlled: true });
		expect(step.request).toEqual({ open: true, reason: 'trigger-hover', trigger: T2 });
		expect(step.state).toMatchObject({ mode: { kind: 'pinned', since: 'trigger-press', pendingOpen: null } });
	});

	it('walks the hover phases: impatient, patient after the click threshold, leaving, and back', () => {
		const { steps } = run(plain, [enter(), openTimer(), patient, leave, enter()]);
		expect(steps.slice(1).map((step) => (step.state.kind === 'open' ? step.state.mode : null))).toEqual([
			{ kind: 'hovering', phase: 'impatient' },
			{ kind: 'hovering', phase: 'patient' },
			{ kind: 'hovering', phase: 'leaving', returnsTo: 'nested', endReason: 'trigger-hover' },
			{ kind: 'hovering', phase: 'impatient' },
		]);
	});
});

describe('BrnPopover model, events a state has no use for', () => {
	it('a closed or closing popover ignores an owner that is gone', () => {
		const gone: BrnPopoverEvent = { type: 'owner-gone', trigger: T1 };
		const closed = run(plain, [gone]);
		expect(closed.steps[0]).toEqual({ state: initialBrnPopoverState(false, plain), commands: [], request: null });
		const closing = run(plain, [press(), { type: 'escape-key' }, gone]);
		expect(closing.steps[2]?.state).toBe(closing.steps[1]?.state);
		expect(closing.steps[2]?.commands).toEqual([]);
	});

	it('a program close while closing forgets a pending hover open and cancels its timer', () => {
		const { steps } = run(plain, [
			press(),
			{ type: 'escape-key' },
			enter(T2),
			{ type: 'program-close' },
			openTimer(T2),
		]);
		expect(steps[3]?.commands).toEqual([{ type: 'cancel-timer', timer: 'hover-open' }]);
		expect(steps[3]?.request).toBeNull();
		expect(steps[4]?.state.kind).toBe('closing');
	});

	it('a program close while closing with nothing pending changes nothing', () => {
		const { steps } = run(plain, [press(), { type: 'escape-key' }, { type: 'program-close' }]);
		expect(steps[2]?.state).toBe(steps[1]?.state);
		expect(steps[2]?.commands).toEqual([]);
	});

	it('a focused trigger does not pend a hover open while a press close is running', () => {
		const { steps } = run(plain, [press(), { type: 'escape-key' }, enter(T2, 'focus'), openTimer(T2)]);
		expect(steps[2]?.commands).toEqual([]);
		expect(steps[3]?.state.kind).toBe('closing');
	});
});
