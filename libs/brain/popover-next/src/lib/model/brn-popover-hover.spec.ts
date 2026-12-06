import type { BrnPopoverContext, BrnPopoverEvent, BrnPopoverState, BrnPopoverStep } from './brn-popover-model';
import { toBrnTriggerId } from './brn-popover-model';
import { initialBrnPopoverState, nextBrnPopoverState } from './brn-popover-transition';

const T1 = toBrnTriggerId('t1');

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

const enter: BrnPopoverEvent = { type: 'hover-enter', trigger: T1, delay: 300 };
const leave: BrnPopoverEvent = { type: 'hover-leave', closeDelay: 50 };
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
		expect(state).toMatchObject({ kind: 'open', owner: { trigger: T1, input: 'hover' } });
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
		expect(state).toMatchObject({ kind: 'open', owner: { trigger: T1, input: 'hover' }, hover: 'impatient' });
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
		expect(steps[4]?.state).toMatchObject({ kind: 'open', hover: 'held' });
		expect(steps[8]?.state).toMatchObject({ kind: 'open', hover: 'impatient' });
		expect(state.kind).toBe('closing');
	});
});
