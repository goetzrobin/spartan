import { brnDefaultContext } from './brn-popover-context';
import type { BrnPopoverContext, BrnPopoverEvent, BrnPopoverState, BrnPopoverStep } from './brn-popover-model';
import { toBrnTriggerId } from './brn-popover-model';
import { initialBrnPopoverState, nextBrnPopoverState } from './brn-popover-transition';

const T1 = toBrnTriggerId('t1');
const plain = brnDefaultContext(false);

const enter: BrnPopoverEvent = { type: 'hover-enter', trigger: T1, delay: 300, via: 'hover' };
const openTimer: BrnPopoverEvent = { type: 'timer-elapsed', timer: 'hover-open', trigger: T1 };
const closeTimer: BrnPopoverEvent = { type: 'timer-elapsed', timer: 'hover-close', trigger: null };
const press: BrnPopoverEvent = { type: 'trigger-press', trigger: T1, input: 'mouse' };
const released = (closeDelay: number): BrnPopoverEvent => ({ type: 'parent-released', closeDelay });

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

	it('closes a pinned popover at once without moving focus', () => {
		const { state, steps } = run(plain, [press, released(150)]);
		expect(state).toMatchObject({ kind: 'closing', reason: 'focus-out', cause: 'dismissed' });
		expect(steps[1]?.commands.map((command) => command.type)).toEqual(['leave-tree']);
	});

	it('keeps a pinned popover that traps focus open', () => {
		const modal: BrnPopoverContext = { ...plain, modal: 'trap-focus' };
		const { state, steps } = run(modal, [press, released(0)]);
		expect(state).toMatchObject({ kind: 'open', mode: { kind: 'pinned' } });
		expect(steps[1]?.commands).toEqual([]);
	});
});
