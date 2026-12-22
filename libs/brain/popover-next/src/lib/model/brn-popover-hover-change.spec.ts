import { brnMs } from '@spartan-ng/brain/core';
import { brnDefaultContext } from './brn-popover-context';
import { brnPopoverChangedByHover } from './brn-popover-hover-change';
import { type BrnPopoverEvent, type BrnPopoverState, toBrnTriggerId } from './brn-popover-model';
import { initialBrnPopoverState, nextBrnPopoverState } from './brn-popover-transition';

const T1 = toBrnTriggerId('t1');
const plain = brnDefaultContext(false);
const enter = (via: 'hover' | 'focus'): BrnPopoverEvent => ({
	type: 'hover-enter',
	trigger: T1,
	delay: 0,
	via,
	warm: false,
});
const leave: BrnPopoverEvent = {
	type: 'hover-leave',
	closeDelay: brnMs(0),
	from: { kind: 'trigger', trigger: T1 },
	via: 'hover',
};
const press: BrnPopoverEvent = {
	type: 'trigger-press',
	trigger: T1,
	input: 'mouse',
	action: 'activate',
	release: 'consumed',
};

function after(...events: BrnPopoverEvent[]): BrnPopoverState {
	return events.reduce(
		(state, event) => nextBrnPopoverState(state, event, plain).state,
		initialBrnPopoverState(false, plain),
	);
}

describe('brnPopoverChangedByHover', () => {
	it.each([
		{ name: 'closed', events: [], kind: 'closed', byHover: false },
		{ name: 'opened by pointer hover', events: [enter('hover')], kind: 'open', byHover: true },
		{ name: 'opened by focus', events: [enter('focus')], kind: 'open', byHover: false },
		{ name: 'opened by a press', events: [press], kind: 'open', byHover: false },
		{ name: 'pinned by a click after a hover open', events: [enter('hover'), press], kind: 'open', byHover: true },
		{
			name: 'closing as the pointer left',
			events: [enter('hover'), leave, { type: 'timer-elapsed', timer: 'hover-close', trigger: null } as const],
			kind: 'closing',
			byHover: true,
		},
		{
			name: 'closing on Escape',
			events: [enter('hover'), { type: 'escape-key' } as const],
			kind: 'closing',
			byHover: false,
		},
	])('is $byHover when $name', ({ events, kind, byHover }) => {
		const state = after(...events);
		expect(state.kind).toBe(kind);
		expect(brnPopoverChangedByHover(state)).toBe(byHover);
	});
});
