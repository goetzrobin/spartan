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
});
const enter = (trigger = T1): BrnPopoverEvent => ({ type: 'hover-enter', trigger, delay: 300 });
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
			expect(brnPopoverActiveTrigger(steps[0].state)).toBe(T1);
			expect(brnPopoverTriggerStatus(steps[0].state, T3)).toBe('inactive');
			expect(state).toMatchObject({ kind: 'closing', reason: 'trigger-press' });
		},
	);

	it('a modal popup closes from the Close part [detached-8]', () => {
		const context = { ...brnDefaultContext(false), modal: true, closePart: true };
		const { state } = run([press(T1), { type: 'close-press' }], context);
		expect(state).toMatchObject({ kind: 'closing', reason: 'close-press' });
	});

	it('a hover opens it, and after the patient-click time a leave and a close by code close it [detached-10]', () => {
		const { steps, state } = run([
			enter(),
			openTimer,
			patient,
			{ type: 'hover-leave', closeDelay: 0 },
			{ type: 'program-close' },
		]);
		expect(steps[1].state).toMatchObject({ kind: 'open', hover: 'impatient' });
		expect(state.kind).toBe('closing');
	});

	it('a press takes over a hover-opened popup and marks the trigger pressed [detached-11]', () => {
		const { state } = run([enter(), openTimer, press(T1)]);
		expect(state).toMatchObject({ kind: 'open', hover: 'stuck' });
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
		expect(steps[1].request).toEqual({ open: false, reason: 'escape-key', trigger: T2 });
	});

	it('after the opening trigger is removed it stays open, and a close reports no trigger [detached-conformance-4]', () => {
		const { steps } = run([press(T2), { type: 'trigger-removed', trigger: T2 }, escape]);
		expect(steps[1].state.kind).toBe('open');
		expect(steps[2].request).toEqual({ open: false, reason: 'escape-key', trigger: null });
	});

	it('opening by code with a trigger makes that trigger active [detached-conformance-11]', () => {
		const { steps } = run([{ type: 'program-open', trigger: T2 }, { type: 'program-close' }]);
		expect(brnPopoverActiveTrigger(steps[0].state)).toBe(T2);
		expect(steps[1].state.kind).toBe('closing');
	});
});
