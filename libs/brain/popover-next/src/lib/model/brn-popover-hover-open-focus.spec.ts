import { brnMs } from '@spartan-ng/brain/core';
import { brnDefaultContext } from './brn-popover-context';
import {
	type BrnHoverOpenFocus,
	type BrnPopoverCommand,
	type BrnPopoverContext,
	type BrnPopoverEvent,
	type BrnPopoverState,
	toBrnTriggerId,
} from './brn-popover-model';
import { initialBrnPopoverState, nextBrnPopoverState } from './brn-popover-transition';

const T1 = toBrnTriggerId('t1');
const enter = (via: 'hover' | 'focus', delay: number): BrnPopoverEvent => ({
	type: 'hover-enter',
	trigger: T1,
	delay,
	via,
	warm: false,
});
const elapsed = (timer: 'hover-open' | 'hover-close'): BrnPopoverEvent => ({
	type: 'timer-elapsed',
	timer,
	trigger: timer === 'hover-open' ? T1 : null,
});
const leave: BrnPopoverEvent = { type: 'hover-leave', closeDelay: brnMs(0), from: { kind: 'popup' }, via: 'hover' };
const openInput = (open: boolean): BrnPopoverEvent => ({ type: 'open-input', open });
const FOCUS_INITIAL: BrnPopoverCommand = {
	type: 'focus',
	target: 'popup-initial',
	when: 'always',
	trigger: T1,
	source: { kind: 'trigger', gesture: { kind: 'hover', via: 'hover', warm: false } },
};

type OpeningRow =
	| 'closed, hovered without a delay'
	| 'closed, hovered until the delay ended'
	| 'closed, focused'
	| 'closing after a hover, hovered again'
	| 'closing after a dismissal, hovered until the delay ended'
	| 'controlled, hovered and accepted'
	| 'controlled, closed and opened again by its input';

const openings: { readonly [Row in OpeningRow]: readonly [boolean, readonly BrnPopoverEvent[]] } = {
	'closed, hovered without a delay': [false, [enter('hover', 0)]],
	'closed, hovered until the delay ended': [false, [enter('hover', 300), elapsed('hover-open')]],
	'closed, focused': [false, [enter('focus', 0)]],
	'closing after a hover, hovered again': [
		false,
		[enter('hover', 0), leave, elapsed('hover-close'), enter('hover', 0)],
	],
	'closing after a dismissal, hovered until the delay ended': [
		false,
		[{ type: 'program-open', trigger: T1 }, { type: 'escape-key' }, enter('hover', 300), elapsed('hover-open')],
	],
	'controlled, hovered and accepted': [true, [enter('hover', 0), openInput(true)]],
	'controlled, closed and opened again by its input': [
		true,
		[enter('hover', 0), openInput(true), openInput(false), openInput(true)],
	],
};

const table: { readonly [Row in OpeningRow]: { readonly [Focus in BrnHoverOpenFocus]: 'focuses' | 'leaves focus' } } = {
	'closed, hovered without a delay': { none: 'leaves focus', initial: 'focuses' },
	'closed, hovered until the delay ended': { none: 'leaves focus', initial: 'focuses' },
	'closed, focused': { none: 'leaves focus', initial: 'leaves focus' },
	'closing after a hover, hovered again': { none: 'leaves focus', initial: 'focuses' },
	'closing after a dismissal, hovered until the delay ended': { none: 'leaves focus', initial: 'focuses' },
	'controlled, hovered and accepted': { none: 'leaves focus', initial: 'focuses' },
	'controlled, closed and opened again by its input': { none: 'leaves focus', initial: 'focuses' },
};

function run(context: BrnPopoverContext, events: readonly BrnPopoverEvent[]) {
	const steps: { state: BrnPopoverState; commands: readonly BrnPopoverCommand[] }[] = [];
	let state = initialBrnPopoverState(false, context);
	for (const event of events) {
		const step = nextBrnPopoverState(state, event, context);
		steps.push(step);
		state = step.state;
	}
	return { state, commands: steps.at(-1)?.commands ?? [] };
}

describe('the focus of a popover that opens on hover', () => {
	describe.each(Object.keys(table) as OpeningRow[])('%s', (row) => {
		it.each(['none', 'initial'] as const satisfies readonly BrnHoverOpenFocus[])('with %s', (hoverOpenFocus) => {
			const [controlled, events] = openings[row];
			const { state, commands } = run({ ...brnDefaultContext(controlled), hoverOpenFocus }, events);
			expect(state).toMatchObject({ kind: 'open', mode: { kind: 'hovering' } });
			expect(commands.filter((command) => command.type === 'focus')).toEqual(
				table[row][hoverOpenFocus] === 'focuses' ? [FOCUS_INITIAL] : [],
			);
		});
	});

	it('still closes when the pointer leaves, and then returns no focus', () => {
		const context: BrnPopoverContext = { ...brnDefaultContext(false), hoverOpenFocus: 'initial' };
		const { state, commands } = run(context, [enter('hover', 0), leave, elapsed('hover-close')]);
		expect(state.kind).toBe('closing');
		expect(commands.some((command) => command.type === 'focus')).toBe(false);
	});
});
