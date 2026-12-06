import { brnDefaultContext } from './brn-popover-context';
import type { BrnPopoverContext, BrnPopoverEvent, BrnPopoverState, BrnPopoverStep } from './brn-popover-model';
import { toBrnTriggerId } from './brn-popover-model';
import { initialBrnPopoverState, nextBrnPopoverState } from './brn-popover-transition';

const T1 = toBrnTriggerId('t1');
const plain = brnDefaultContext(false);
const controlled: BrnPopoverContext = { ...plain, controlled: true };

const enter: BrnPopoverEvent = { type: 'hover-enter', trigger: T1, delay: 300, via: 'hover' };
const openTimer: BrnPopoverEvent = { type: 'timer-elapsed', timer: 'hover-open', trigger: T1 };
const press: BrnPopoverEvent = { type: 'trigger-press', trigger: T1, input: 'mouse' };
const dismiss: BrnPopoverEvent = { type: 'dismiss' };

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

	it('closes a popover that follows the hover at once, as if the hover had ended', () => {
		const { state, steps } = run(plain, [enter, openTimer, dismiss]);
		expect(state).toMatchObject({ kind: 'closing', reason: 'trigger-hover', cause: 'hover-ended' });
		expect(steps[2]?.request).toEqual({ open: false, reason: 'trigger-hover', trigger: T1 });
		expect(steps[2]?.commands.map((command) => command.type)).not.toContain('focus');
	});

	it('closes a pinned popover without moving focus', () => {
		const { state, steps } = run(plain, [press, dismiss]);
		expect(state).toMatchObject({ kind: 'closing', reason: 'focus-out', cause: 'dismissed' });
		expect(steps[1]?.commands.map((command) => command.type)).toEqual(['leave-tree']);
	});

	it('asks a controlled popover to close in the same step and closes when the input follows', () => {
		const { state, steps } = run(controlled, [enter, openTimer, { type: 'open-input', open: true }, dismiss]);
		expect(steps[3]?.request).toEqual({ open: false, reason: 'trigger-hover', trigger: T1 });
		const closed = nextBrnPopoverState(state, { type: 'open-input', open: false }, controlled);
		expect(closed.state).toMatchObject({ kind: 'closing', reason: 'trigger-hover', cause: 'hover-ended' });
	});

	it('leaves a closing popover as it is', () => {
		const { state, steps } = run(plain, [press, { type: 'escape-key' }, dismiss]);
		expect(steps[2]?.commands).toEqual([]);
		expect(state).toMatchObject({ kind: 'closing', reason: 'escape-key' });
	});
});
