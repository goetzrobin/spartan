import type { BrnPopoverContext, BrnPopoverEvent, BrnPopoverStep } from './brn-popover-model';
import { toBrnTriggerId } from './brn-popover-model';
import { initialBrnPopoverState, nextBrnPopoverState } from './brn-popover-transition';

const T1 = toBrnTriggerId('t1');

const modal: BrnPopoverContext = {
	controlled: false,
	triggerId: null,
	modal: true,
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

const enter: BrnPopoverEvent = { type: 'hover-enter', trigger: T1, delay: 100, via: 'hover', warm: false };
const openTimer: BrnPopoverEvent = { type: 'timer-elapsed', timer: 'hover-open', trigger: T1 };
const press: BrnPopoverEvent = {
	type: 'trigger-press',
	trigger: T1,
	input: 'mouse',
	action: 'activate',
	release: 'consumed',
};

function run(events: BrnPopoverEvent[], context = modal): BrnPopoverStep[] {
	let state = initialBrnPopoverState(false, context);
	return events.map((event) => {
		const step = nextBrnPopoverState(state, event, context);
		state = step.state;
		return step;
	});
}

const types = (step: BrnPopoverStep | undefined) => step?.commands.map((command) => command.type) ?? [];

describe('BrnPopover model, modal and hover', () => {
	it('a hover open is not modal: no backdrop and no scroll lock [backdrop-4]', () => {
		const steps = run([enter, openTimer]);
		expect(steps[1]?.state.kind).toBe('open');
		expect(types(steps[1])).not.toContain('show-backdrop');
		expect(types(steps[1])).not.toContain('lock-scroll');
	});

	it('a click open is modal: backdrop and scroll lock, with the input [backdrop-5]', () => {
		const steps = run([press]);
		expect(types(steps[0])).toContain('show-backdrop');
		expect(steps[0]?.commands).toContainEqual({ type: 'lock-scroll', when: 'immediate' });
	});

	it('a hover open becomes modal once clicked [root-63]', () => {
		const steps = run([enter, openTimer, press]);
		expect(steps[2]?.state).toMatchObject({ kind: 'open', mode: { kind: 'pinned', since: 'early-click' } });
		expect(steps[2]?.commands).toContainEqual({ type: 'lock-scroll', when: 'immediate' });
		expect(types(steps[2])).toContain('show-backdrop');
	});

	it('the same for trap-focus: the page becomes inert only once clicked', () => {
		const steps = run([enter, openTimer, press], { ...modal, modal: 'trap-focus' });
		expect(types(steps[1])).not.toContain('make-outside-inert');
		expect(types(steps[2])).toContain('make-outside-inert');
	});

	it('after an impatient click and a Close press, hover opens it again, not modal [root-64]', () => {
		const steps = run([
			enter,
			openTimer,
			press,
			{ type: 'close-press', reason: 'close-press' },
			{ type: 'exit-finished' },
			enter,
			openTimer,
		]);
		expect(types(steps[3])).toEqual(expect.arrayContaining(['unlock-scroll', 'hide-backdrop']));
		expect(steps[4]?.state.kind).toBe('closed');
		expect(steps[6]?.state).toMatchObject({ kind: 'open', mode: { kind: 'hovering', phase: 'impatient' } });
		expect(types(steps[6])).not.toContain('show-backdrop');
	});
});
