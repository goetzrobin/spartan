import { brnMs } from '@spartan-ng/brain/core';
import { brnDefaultContext } from './brn-popover-context';
import type { BrnPopoverContext, BrnPopoverEvent, BrnPopoverState, BrnPopoverStep } from './brn-popover-model';
import { toBrnTriggerId } from './brn-popover-model';
import { initialBrnPopoverState, nextBrnPopoverState } from './brn-popover-transition';

const T1 = toBrnTriggerId('t1');
const T2 = toBrnTriggerId('t2');
const keepsHover: BrnPopoverContext = { ...brnDefaultContext(false), popupPress: 'keeps-hover' };
const pins: BrnPopoverContext = { ...brnDefaultContext(false), popupPress: 'pins' };

const enter = (trigger = T1): BrnPopoverEvent => ({
	type: 'hover-enter',
	trigger,
	delay: 50,
	via: 'hover',
	warm: false,
});
const openTimer: BrnPopoverEvent = { type: 'timer-elapsed', timer: 'hover-open', trigger: T1 };
const closeTimer: BrnPopoverEvent = { type: 'timer-elapsed', timer: 'hover-close', trigger: null };
const patient: BrnPopoverEvent = { type: 'timer-elapsed', timer: 'patient-click', trigger: null };
const openerPress: BrnPopoverEvent = { type: 'popup-opener-press' };
const plainPress: BrnPopoverEvent = { type: 'popup-press' };
const leavePopup: BrnPopoverEvent = {
	type: 'hover-leave',
	closeDelay: brnMs(50),
	from: { kind: 'popup' },
	via: 'hover',
};
const leaveTrigger: BrnPopoverEvent = {
	type: 'hover-leave',
	closeDelay: brnMs(50),
	from: { kind: 'trigger', trigger: T1 },
	via: 'hover',
};
const crossFromTrigger: BrnPopoverEvent = {
	type: 'hover-cross',
	closeDelay: brnMs(50),
	from: { kind: 'trigger', trigger: T1 },
	exit: { x: 10, y: 10 },
};
const blurElsewhere: BrnPopoverEvent = {
	type: 'hover-leave',
	closeDelay: brnMs(50),
	from: { kind: 'popup' },
	via: 'focus',
	to: { kind: 'elsewhere' },
};
const press: BrnPopoverEvent = {
	type: 'trigger-press',
	trigger: T1,
	input: 'mouse',
	action: 'activate',
	release: 'consumed',
};

function run(context: BrnPopoverContext, events: readonly BrnPopoverEvent[]) {
	const steps: BrnPopoverStep[] = [];
	const state = events.reduce<BrnPopoverState>(
		(current, event) => {
			const step = nextBrnPopoverState(current, event, context);
			steps.push(step);
			return step.state;
		},
		initialBrnPopoverState(false, context),
	);
	return { state, steps };
}

const hoverOpened = [enter(), openTimer];

describe('BrnPopover model, a press on a control that opens a popup inside a hover-opened popup', () => {
	it('keeps the popup open when the pointer leaves it afterwards, as a modal dialog opened by the press makes it do', () => {
		const { state, steps } = run(keepsHover, [...hoverOpened, openerPress, leavePopup, closeTimer]);
		expect(steps[2]?.state).toMatchObject({ kind: 'open', mode: { phase: 'interacted', patience: 'impatient' } });
		expect(steps[3]?.commands).toEqual([]);
		expect(state).toMatchObject({ kind: 'open', mode: { kind: 'hovering', phase: 'interacted' } });
	});

	it('keeps it open when the pointer leaves the trigger, and does not track the way to the popup', () => {
		const { state, steps } = run(keepsHover, [...hoverOpened, openerPress, crossFromTrigger, leaveTrigger]);
		expect(steps[3]?.commands).toEqual([]);
		expect(steps[4]?.commands).toEqual([]);
		expect(state).toMatchObject({ kind: 'open', mode: { phase: 'interacted' } });
	});

	it('forgets the press when a later press inside the popup lands on anything else, so leaving closes it again', () => {
		const { state } = run(keepsHover, [...hoverOpened, openerPress, plainPress, leavePopup, closeTimer]);
		expect(state).toMatchObject({ kind: 'closing', cause: 'hover-ended' });
	});

	it('forgets the press once the popup has closed', () => {
		const reopened = [...hoverOpened, openerPress, { type: 'escape-key' } as const, { type: 'exit-finished' } as const];
		const { state } = run(keepsHover, [...reopened, ...hoverOpened, leavePopup, closeTimer]);
		expect(state).toMatchObject({ kind: 'closing', cause: 'hover-ended' });
	});

	it('forgets the press when the hover moves to another trigger', () => {
		const { state } = run(keepsHover, [...hoverOpened, openerPress, enter(T2), leavePopup]);
		expect(state).toMatchObject({ kind: 'open', mode: { kind: 'hovering', phase: 'leaving' } });
	});

	it('still ends the hover when focus leaves the popup', () => {
		const { state } = run(keepsHover, [...hoverOpened, openerPress, blurElsewhere, closeTimer]);
		expect(state).toMatchObject({ kind: 'closing', cause: 'hover-ended' });
	});

	it('keeps counting patience, so a trigger press closes once the stick window has passed', () => {
		const early = run(keepsHover, [...hoverOpened, openerPress, press]);
		expect(early.state).toMatchObject({ kind: 'open', mode: { kind: 'pinned', since: 'early-click' } });
		const late = run(keepsHover, [...hoverOpened, openerPress, patient, press]);
		expect(late.state).toMatchObject({ kind: 'closing', reason: 'trigger-press' });
	});

	it('does not stop a close that the pointer already started by leaving', () => {
		const { state } = run(keepsHover, [...hoverOpened, leavePopup, openerPress, closeTimer]);
		expect(state).toMatchObject({ kind: 'closing', cause: 'hover-ended' });
	});

	it('pins the popup like any other press inside it when a press inside pins', () => {
		const { state } = run(pins, [...hoverOpened, openerPress, leavePopup, closeTimer]);
		expect(state).toMatchObject({ kind: 'open', mode: { kind: 'pinned', since: 'popup-press' } });
	});
});
