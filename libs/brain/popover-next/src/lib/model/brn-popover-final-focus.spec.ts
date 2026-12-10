import { brnDefaultContext } from './brn-popover-context';
import type { BrnPopoverCommand, BrnPopoverContext, BrnPopoverEvent, BrnPopoverStep } from './brn-popover-model';
import { toBrnTriggerId } from './brn-popover-model';
import { initialBrnPopoverState, nextBrnPopoverState } from './brn-popover-transition';

const T1 = toBrnTriggerId('t1');
const press: BrnPopoverEvent = { type: 'trigger-press', trigger: T1, input: 'mouse' };
const escape: BrnPopoverEvent = { type: 'escape-key' };

function run(events: BrnPopoverEvent[], context: BrnPopoverContext = brnDefaultContext(false)): BrnPopoverStep[] {
	let state = initialBrnPopoverState(false, context);
	return events.map((event) => {
		const step = nextBrnPopoverState(state, event, context);
		state = step.state;
		return step;
	});
}

const focusOf = (step: BrnPopoverStep | undefined): BrnPopoverCommand[] =>
	step?.commands.filter((command) => command.type === 'focus' || command.type === 'focus-final') ?? [];

const custom = { ...brnDefaultContext(false), finalFocus: 'custom' as const };

describe('BrnPopover model, focus after close', () => {
	it('focuses what had focus before opening when the trigger is gone [ngp-9]', () => {
		const steps = run([press, { type: 'trigger-removed', trigger: T1 }, escape]);
		expect(focusOf(steps[2])).toEqual([{ type: 'focus', target: 'before-open', trigger: null, source: null }]);
	});

	it('hands a custom finalFocus the close reason, also after the trigger is removed [ngp-10, ngp-11, ngp-12]', () => {
		expect(focusOf(run([press, { type: 'close-press' }], custom)[1])).toEqual([
			{ type: 'focus-final', reason: 'close-press', trigger: T1 },
		]);
		expect(focusOf(run([press, { type: 'trigger-removed', trigger: T1 }, escape], custom)[2])).toEqual([
			{ type: 'focus-final', reason: 'escape-key', trigger: null },
		]);
	});

	it('moves no focus at all with finalFocus false [ngp-14]', () => {
		const none = { ...brnDefaultContext(false), finalFocus: 'none' as const };
		for (const close of [escape, { type: 'close-press' } as const, { type: 'program-close' } as const]) {
			expect(focusOf(run([press, close], none)[1])).toEqual([]);
		}
	});

	it('returns focus to the trigger after a click that came before the hover delay [popup-7]', () => {
		const enter: BrnPopoverEvent = { type: 'hover-enter', trigger: T1, delay: 300, via: 'hover', warm: false };
		const steps = run([enter, press, { type: 'close-press' }]);
		expect(focusOf(steps[2])).toEqual([
			{
				type: 'focus',
				target: 'trigger',
				trigger: T1,
				source: { kind: 'trigger', gesture: { kind: 'press', input: 'mouse' } },
			},
		]);
	});

	it('moves no focus on a hover open, nor when that hover open closes [root-25, root-26]', () => {
		const enter: BrnPopoverEvent = { type: 'hover-enter', trigger: T1, delay: 0, via: 'hover', warm: false };
		const opened: BrnPopoverEvent = { type: 'timer-elapsed', timer: 'hover-open', trigger: T1 };
		const left: BrnPopoverEvent = { type: 'hover-leave', closeDelay: 0, from: { kind: 'popup' }, via: 'hover' };
		const closed: BrnPopoverEvent = { type: 'timer-elapsed', timer: 'hover-close', trigger: null };
		const steps = run([enter, opened, left, closed]);
		expect(steps[3]?.state.kind).toBe('closing');
		expect(focusOf(steps[1])).toEqual([]);
		expect(focusOf(steps[3])).toEqual([]);
	});

	it('returns focus to the trigger on a press on the page root [ngp-17]', () => {
		const steps = run([press, { type: 'outside-press', pressed: { kind: 'none' } }]);
		expect(focusOf(steps[1])).toEqual([
			{
				type: 'focus',
				target: 'trigger',
				trigger: T1,
				source: { kind: 'trigger', gesture: { kind: 'press', input: 'mouse' } },
			},
		]);
	});
	it('moves no focus for a close reason in finalFocusBlockedBy, and still does for other reasons', () => {
		const blocked = { ...brnDefaultContext(false), finalFocusBlockedBy: ['outside-press' as const] };
		expect(focusOf(run([press, { type: 'outside-press', pressed: { kind: 'none' } }], blocked)[1])).toEqual([]);
		expect(focusOf(run([press, escape], blocked)[1])).toEqual([
			{
				type: 'focus',
				target: 'trigger',
				trigger: T1,
				source: { kind: 'trigger', gesture: { kind: 'press', input: 'mouse' } },
			},
		]);
	});

	it('with finalFocusWhen lost, returns focus only if it is lost: to the trigger, or to what had it before opening', () => {
		const lost = { ...brnDefaultContext(false), finalFocusWhen: 'lost' as const };
		expect(focusOf(run([press, escape], lost)[1])).toEqual([
			{
				type: 'focus',
				target: 'trigger-if-lost',
				trigger: T1,
				source: { kind: 'trigger', gesture: { kind: 'press', input: 'mouse' } },
			},
		]);
		expect(focusOf(run([press, { type: 'trigger-removed', trigger: T1 }, escape], lost)[2])).toEqual([
			{ type: 'focus', target: 'before-open-if-lost', trigger: null, source: null },
		]);
	});

	it('lets a custom or false finalFocus win over finalFocusBlockedBy and finalFocusWhen', () => {
		const rule = { finalFocusBlockedBy: ['escape-key' as const], finalFocusWhen: 'lost' as const };
		expect(focusOf(run([press, escape], { ...custom, ...rule })[1])).toEqual([
			{ type: 'focus-final', reason: 'escape-key', trigger: T1 },
		]);
		const none = { ...brnDefaultContext(false), finalFocus: 'none' as const, ...rule };
		expect(focusOf(run([press, { type: 'close-press' }], none)[1])).toEqual([]);
	});

	it('keeps a trap-focus popup open on a press inside, and an outside press still closes it [root-46]', () => {
		const trap = { ...brnDefaultContext(false), modal: 'trap-focus' as const };
		const steps = run([press, { type: 'popup-press' }, { type: 'outside-press', pressed: { kind: 'none' } }], trap);
		expect(steps[1]?.state.kind).toBe('open');
		expect(steps[1]?.request).toBeNull();
		expect(steps[2]?.request).toEqual({ open: false, reason: 'outside-press', trigger: T1 });
	});
});
