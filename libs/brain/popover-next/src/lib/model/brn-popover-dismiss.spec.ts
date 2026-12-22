import { brnMs } from '@spartan-ng/brain/core';
import { brnDefaultContext } from './brn-popover-context';
import type {
	BrnCloseCause,
	BrnPopoverContext,
	BrnPopoverEvent,
	BrnPopoverState,
	BrnPopoverStep,
} from './brn-popover-model';
import { toBrnTriggerId } from './brn-popover-model';
import { initialBrnPopoverState, nextBrnPopoverState } from './brn-popover-transition';

const T1 = toBrnTriggerId('t1');
const plain: BrnPopoverContext = { ...brnDefaultContext(false), focusLeaveElsewhere: 'dismisses' };
const controlled: BrnPopoverContext = { ...plain, controlled: true };

const enter: BrnPopoverEvent = { type: 'hover-enter', trigger: T1, delay: 300, via: 'hover', warm: false };
const openTimer: BrnPopoverEvent = { type: 'timer-elapsed', timer: 'hover-open', trigger: T1 };
const press: BrnPopoverEvent = {
	type: 'trigger-press',
	trigger: T1,
	input: 'mouse',
	action: 'activate',
	release: 'consumed',
};
const dismiss: BrnPopoverEvent = {
	type: 'hover-leave',
	closeDelay: brnMs(0),
	from: { kind: 'trigger', trigger: T1 },
	via: 'focus',
	to: { kind: 'elsewhere' },
};
const enterAt = (delay: number): BrnPopoverEvent => ({
	type: 'hover-enter',
	trigger: T1,
	delay,
	via: 'hover',
	warm: false,
});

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

describe('dismiss', () => {
	it('forgets a hover that was about to open a closed popover', () => {
		const { state, steps } = run(plain, [enter, dismiss, openTimer]);
		expect(steps[1]?.commands).toEqual([{ type: 'cancel-timer', timer: 'hover-open' }]);
		expect(state).toMatchObject({ kind: 'closed', pendingOpen: null });
	});

	it('closes a popover that follows the hover at once as dismissed, with the reason it was given', () => {
		const { state, steps } = run(plain, [enter, openTimer, dismiss]);
		expect(state).toMatchObject({ kind: 'closing', reason: 'trigger-focus', cause: 'dismissed' });
		expect(steps[2]?.request).toEqual({ open: false, reason: 'trigger-focus', trigger: T1 });
		expect(steps[2]?.commands.map((command) => command.type)).not.toContain('focus');
	});

	it('closes a pinned popover as dismissed without moving focus', () => {
		const { state, steps } = run(plain, [press, { type: 'dismiss', reason: 'disabled' }]);
		expect(state).toMatchObject({ kind: 'closing', reason: 'disabled', cause: 'dismissed' });
		expect(steps[1]?.commands.map((command) => command.type)).toEqual([
			'leave-tree',
			'cancel-focus-frame',
			'owner-changed',
		]);
	});

	it('closes a pinned popover that traps focus too', () => {
		const modal: BrnPopoverContext = { ...plain, modal: 'trap-focus' };
		const { state } = run(modal, [press, dismiss]);
		expect(state).toMatchObject({ kind: 'closing', reason: 'trigger-focus', cause: 'dismissed' });
	});

	it('asks a controlled popover to close in the same step and closes when the input follows', () => {
		const { state, steps } = run(controlled, [enter, openTimer, { type: 'open-input', open: true }, dismiss]);
		expect(steps[3]?.request).toEqual({ open: false, reason: 'trigger-focus', trigger: T1 });
		const closed = nextBrnPopoverState(state, { type: 'open-input', open: false }, controlled);
		expect(closed.state).toMatchObject({ kind: 'closing', reason: 'trigger-focus', cause: 'dismissed' });
	});

	it('reopens at once on a hover with no delay during the exit, as a warm group asks', () => {
		const { state, steps } = run(plain, [enter, openTimer, dismiss, enterAt(0)]);
		expect(steps[3]?.request).toEqual({ open: true, reason: 'trigger-hover', trigger: T1 });
		expect(state).toMatchObject({ kind: 'open', mode: { kind: 'hovering', phase: 'impatient' } });
	});

	it('waits for the delay of a hover during the exit when the group is cold or there is none', () => {
		const { state, steps } = run(plain, [enter, openTimer, dismiss, enterAt(300)]);
		expect(steps[3]?.request).toBeNull();
		expect(steps[3]?.commands).toEqual([{ type: 'start-timer', timer: 'hover-open', ms: 300, trigger: T1 }]);
		expect(state).toMatchObject({ kind: 'closing', cause: 'dismissed', pendingOpen: { trigger: T1, via: 'hover' } });
		const opened = nextBrnPopoverState(state, openTimer, plain);
		expect(opened.state).toMatchObject({ kind: 'open', mode: { kind: 'hovering' } });
	});

	it('reopens at once on a hover during the exit of a popover whose hover ended', () => {
		const leave: BrnPopoverEvent = {
			type: 'hover-leave',
			closeDelay: brnMs(0),
			from: { kind: 'trigger', trigger: T1 },
			via: 'hover',
		};
		const closeTimer: BrnPopoverEvent = { type: 'timer-elapsed', timer: 'hover-close', trigger: null };
		const { state, steps } = run(plain, [enter, openTimer, leave, closeTimer, enterAt(300)]);
		expect(steps[3]?.state).toMatchObject({ kind: 'closing', cause: 'hover-ended' });
		expect(steps[4]?.request).toEqual({ open: true, reason: 'trigger-hover', trigger: T1 });
		expect(state.kind).toBe('open');
	});

	it('opens at once on a hover with no delay after the exit, and waits for a delay otherwise', () => {
		const exit: BrnPopoverEvent = { type: 'exit-finished' };
		const warm = run(plain, [enter, openTimer, dismiss, exit, enterAt(0)]);
		expect(warm.steps[4]?.request).toEqual({ open: true, reason: 'trigger-hover', trigger: T1 });
		const cold = run(plain, [enter, openTimer, dismiss, exit, enterAt(300)]);
		expect(cold.steps[4]?.request).toBeNull();
		expect(cold.state).toMatchObject({ kind: 'closed', pendingOpen: { trigger: T1, via: 'hover' } });
	});

	it('ignores focus that comes back during the exit', () => {
		const focus: BrnPopoverEvent = { type: 'hover-enter', trigger: T1, delay: 0, via: 'focus', warm: false };
		const { state, steps } = run(plain, [enter, openTimer, dismiss, focus]);
		expect(steps[3]?.commands).toEqual([]);
		expect(state).toMatchObject({ kind: 'closing', cause: 'dismissed', pendingOpen: null });
	});

	it('forgets a hover that was about to reopen when it is dismissed again', () => {
		const { state, steps } = run(plain, [enter, openTimer, dismiss, enterAt(300), dismiss]);
		expect(steps[4]?.commands).toEqual([{ type: 'cancel-timer', timer: 'hover-open' }]);
		expect(state).toMatchObject({ kind: 'closing', pendingOpen: null });
	});

	it('leaves a closing popover as it is', () => {
		const { state, steps } = run(plain, [press, { type: 'escape-key' }, dismiss]);
		expect(steps[2]?.commands).toEqual([]);
		expect(state).toMatchObject({ kind: 'closing', reason: 'escape-key' });
	});

	it('closes an open popover as dismissed when a sibling opened', () => {
		const { state, steps } = run(plain, [enter, openTimer, { type: 'dismiss', reason: 'sibling-open' }]);
		expect(steps[2]?.request).toEqual({ open: false, reason: 'sibling-open', trigger: T1 });
		expect(state).toMatchObject({ kind: 'closing', reason: 'sibling-open', cause: 'dismissed' });
	});

	it('ends the exit of a closing popover at once when a sibling opened, forgetting a pending hover', () => {
		const { state, steps } = run(plain, [
			press,
			{ type: 'escape-key' },
			enter,
			{ type: 'dismiss', reason: 'sibling-open' },
		]);
		expect(steps[3]?.commands.map((command) => command.type)).toEqual([
			'cancel-timer',
			'stop-positioning',
			'unmount-view',
			'emit-change-complete',
			'owner-changed',
		]);
		expect(steps[3]?.request).toBeNull();
		expect(state).toMatchObject({ kind: 'closed', lastClose: { reason: 'escape-key' }, pendingOpen: null });
	});
});

describe('re-entry while closing, per close cause and the warmth the hover carries', () => {
	const closeTimer: BrnPopoverEvent = { type: 'timer-elapsed', timer: 'hover-close', trigger: null };
	const leave: BrnPopoverEvent = {
		type: 'hover-leave',
		closeDelay: brnMs(0),
		from: { kind: 'trigger', trigger: T1 },
		via: 'hover',
	};
	const closing: { readonly [Cause in BrnCloseCause]: readonly BrnPopoverEvent[] } = {
		'hover-ended': [enter, openTimer, leave, closeTimer],
		dismissed: [enter, openTimer, dismiss],
	};
	const outcome: {
		readonly [Cause in BrnCloseCause]: { readonly [Group in 'cold' | 'warm']: BrnPopoverState['kind'] };
	} = {
		'hover-ended': { cold: 'open', warm: 'open' },
		dismissed: { cold: 'closing', warm: 'open' },
	};
	const enters = { cold: enter, warm: { ...enter, warm: true } } as const;

	it.each(
		(Object.keys(outcome) as BrnCloseCause[]).flatMap((cause) =>
			(['cold', 'warm'] as const).map((group) => [cause, group] as const),
		),
	)('a hover with a delay during a %s exit with a %s group gives the listed state', (cause, group) => {
		const { state } = run(plain, closing[cause]);
		expect(state).toMatchObject({ kind: 'closing', cause });
		const step = nextBrnPopoverState(state, enters[group], plain);
		expect(step.state.kind).toBe(outcome[cause][group]);
	});

	it('opens a closed popover at once in a warm group, and after the delay in a cold one', () => {
		const closed = initialBrnPopoverState(false, plain);
		expect(nextBrnPopoverState(closed, { ...enter, warm: true }, plain).request).toEqual({
			open: true,
			reason: 'trigger-hover',
			trigger: T1,
		});
		expect(nextBrnPopoverState(closed, enter, plain).commands).toEqual([
			{ type: 'start-timer', timer: 'hover-open', ms: 300, trigger: T1 },
		]);
	});
});
