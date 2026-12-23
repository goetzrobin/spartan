import { brnMs } from '@spartan-ng/brain/core';
import { brnDefaultContext } from './brn-popover-context';
import type { BrnPopoverCommand, BrnPopoverContext, BrnPopoverEvent, BrnPopoverStep } from './brn-popover-model';
import { toBrnTriggerId } from './brn-popover-model';
import { initialBrnPopoverState, nextBrnPopoverState } from './brn-popover-transition';

const T1 = toBrnTriggerId('t1');
const press: BrnPopoverEvent = {
	type: 'trigger-press',
	trigger: T1,
	input: 'mouse',
	action: 'activate',
	release: 'consumed',
};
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

const custom = { ...brnDefaultContext(false), finalFocus: { kind: 'custom' as const } };

describe('BrnPopover model, focus after close', () => {
	it('focuses what had focus before opening when the trigger is gone [ngp-9]', () => {
		const steps = run([press, { type: 'trigger-removed', trigger: T1 }, escape]);
		expect(focusOf(steps[2])).toEqual([
			{ type: 'focus', target: 'before-open', when: 'always', trigger: null, source: null, ring: 'shown' },
		]);
	});

	it('hands a custom finalFocus the close reason, also after the trigger is removed [ngp-10, ngp-11, ngp-12]', () => {
		expect(focusOf(run([press, { type: 'close-press', reason: 'close-press' }], custom)[1])).toEqual([
			{ type: 'focus-final', reason: 'close-press', closeType: null, trigger: T1, ring: 'browser' },
		]);
		expect(focusOf(run([press, { type: 'trigger-removed', trigger: T1 }, escape], custom)[2])).toEqual([
			{ type: 'focus-final', reason: 'escape-key', closeType: 'keyboard', trigger: null, ring: 'shown' },
		]);
	});

	it('hands a custom finalFocus how the close was made: the press input, keyboard for Escape, none otherwise', () => {
		const closeTypeOf = (events: BrnPopoverEvent[]) =>
			focusOf(run(events, custom).at(-1)).flatMap((command) =>
				command.type === 'focus-final' ? [command.closeType] : [],
			);
		expect(closeTypeOf([press, escape])).toEqual(['keyboard']);
		expect(closeTypeOf([press, { ...press, input: 'touch' }])).toEqual(['touch']);
		expect(closeTypeOf([press, { type: 'program-close' }])).toEqual([null]);
	});

	it('moves no focus at all with finalFocus false [ngp-14]', () => {
		const none = { ...brnDefaultContext(false), finalFocus: { kind: 'none' as const } };
		for (const close of [
			escape,
			{ type: 'close-press', reason: 'close-press' } as const,
			{ type: 'program-close' } as const,
		]) {
			expect(focusOf(run([press, close], none)[1])).toEqual([]);
		}
	});

	it('returns focus to the trigger after a click that came before the hover delay [popup-7]', () => {
		const enter: BrnPopoverEvent = { type: 'hover-enter', trigger: T1, delay: 300, via: 'hover', warm: false };
		const steps = run([enter, press, { type: 'close-press', reason: 'close-press' }]);
		expect(focusOf(steps[2])).toEqual([
			{
				type: 'focus',
				target: 'trigger',
				when: 'always',
				trigger: T1,
				source: { kind: 'trigger', gesture: { kind: 'press', input: 'mouse', action: 'activate' } },
				ring: 'browser',
			},
		]);
	});

	it('moves no focus on a hover open, nor when that hover open closes [root-25, root-26]', () => {
		const enter: BrnPopoverEvent = { type: 'hover-enter', trigger: T1, delay: 0, via: 'hover', warm: false };
		const opened: BrnPopoverEvent = { type: 'timer-elapsed', timer: 'hover-open', trigger: T1 };
		const left: BrnPopoverEvent = { type: 'hover-leave', closeDelay: brnMs(0), from: { kind: 'popup' }, via: 'hover' };
		const closed: BrnPopoverEvent = { type: 'timer-elapsed', timer: 'hover-close', trigger: null };
		const steps = run([enter, opened, left, closed]);
		expect(steps[3]?.state.kind).toBe('closing');
		expect(focusOf(steps[1])).toEqual([]);
		expect(focusOf(steps[3])).toEqual([]);
	});

	it('returns focus to the trigger on a press on the page root [ngp-17]', () => {
		const steps = run([
			press,
			{ type: 'outside-press', pressed: { kind: 'none' }, target: 'page', moment: 'focus-settled' },
		]);
		expect(focusOf(steps[1])).toEqual([
			{
				type: 'focus',
				target: 'trigger',
				when: 'always',
				trigger: T1,
				source: { kind: 'trigger', gesture: { kind: 'press', input: 'mouse', action: 'activate' } },
				ring: 'browser',
			},
		]);
	});

	it('moves no focus for a close reason the trigger rule blocks, and still does for other reasons', () => {
		const rule = { kind: 'trigger' as const, when: 'always' as const, blockedBy: ['outside-press' as const] };
		const blocked = { ...brnDefaultContext(false), finalFocus: rule };
		expect(
			focusOf(
				run(
					[press, { type: 'outside-press', pressed: { kind: 'none' }, target: 'page', moment: 'focus-settled' }],
					blocked,
				)[1],
			),
		).toEqual([]);
		expect(focusOf(run([press, escape], blocked)[1])).toEqual([
			{
				type: 'focus',
				target: 'trigger',
				when: 'always',
				trigger: T1,
				source: { kind: 'trigger', gesture: { kind: 'press', input: 'mouse', action: 'activate' } },
				ring: 'shown',
			},
		]);
	});

	it('with when lost, returns focus only if it is lost: to the trigger, or to what had it before opening', () => {
		const rule = { kind: 'trigger' as const, when: 'lost' as const, blockedBy: [] };
		const lost = { ...brnDefaultContext(false), finalFocus: rule };
		expect(focusOf(run([press, escape], lost)[1])).toEqual([
			{
				type: 'focus',
				target: 'trigger',
				when: 'lost',
				trigger: T1,
				source: { kind: 'trigger', gesture: { kind: 'press', input: 'mouse', action: 'activate' } },
				ring: 'shown',
			},
		]);
		expect(focusOf(run([press, { type: 'trigger-removed', trigger: T1 }, escape], lost)[2])).toEqual([
			{ type: 'focus', target: 'before-open', when: 'lost', trigger: null, source: null, ring: 'shown' },
		]);
	});

	it('keeps a trap-focus popup open on a press inside, and an outside press still closes it [root-46]', () => {
		const trap = { ...brnDefaultContext(false), modal: 'trap-focus' as const };
		const steps = run(
			[
				press,
				{ type: 'popup-press' },
				{ type: 'outside-press', pressed: { kind: 'none' }, target: 'page', moment: 'focus-settled' },
			],
			trap,
		);
		expect(steps[1]?.state.kind).toBe('open');
		expect(steps[1]?.request).toBeNull();
		expect(steps[2]?.request).toEqual({ open: false, reason: 'outside-press', trigger: T1 });
	});

	describe('after a press that has not ended when it closes', () => {
		const text: BrnPopoverEvent = {
			type: 'outside-press',
			pressed: { kind: 'none' },
			target: 'page',
			moment: 'focus-to-come',
		};
		const typesOf = (steps: BrnPopoverStep[]) =>
			steps.at(-1)?.commands.flatMap(({ type }) => (type.startsWith('focus') ? [type] : [])) ?? [];
		const whens = (steps: BrnPopoverStep[]) =>
			focusOf(steps.at(-1)).flatMap((command) => ('when' in command ? [command.when] : []));

		it('waits for the next frame, and returns the focus if it is lost then', () => {
			expect(whens(run([press, text]))).toEqual(['next-frame-if-lost']);
			expect(whens(run([press, { ...text, moment: 'focus-settled' }]))).toEqual(['always']);
		});

		it('with when lost, waits and then looks whether the focus is lost', () => {
			const rule = { kind: 'trigger' as const, when: 'lost' as const, blockedBy: [] };
			const lost = { ...brnDefaultContext(false), finalFocus: rule };
			expect(whens(run([press, text], lost))).toEqual(['next-frame-if-lost']);
		});

		it('waits with a custom finalFocus too, and not after another close', () => {
			expect(typesOf(run([press, text], custom))).toEqual(['focus-final-after-press']);
			expect(typesOf(run([press, escape], custom))).toEqual(['focus-final']);
		});

		it('moves no focus when the rule blocks an outside press', () => {
			const rule = { kind: 'trigger' as const, when: 'always' as const, blockedBy: ['outside-press' as const] };
			expect(focusOf(run([press, text], { ...brnDefaultContext(false), finalFocus: rule })[1])).toEqual([]);
		});

		it('gives a pressed control its focus as before', () => {
			const pressed = { kind: 'control' as const, element: { focus: () => undefined } };
			expect(focusOf(run([press, { ...text, pressed }])[1])).toEqual([
				{ type: 'focus', target: 'pressed-control', control: pressed.element },
			]);
		});

		it('waits when the owner of a controlled popover accepts the close', () => {
			const controlled = brnDefaultContext(true);
			const steps = run(
				[press, { type: 'open-input', open: true }, text, { type: 'open-input', open: false }],
				controlled,
			);
			expect(whens(steps.slice(0, 3))).toEqual([]);
			expect(whens(steps)).toEqual(['next-frame-if-lost']);
		});
	});
});
