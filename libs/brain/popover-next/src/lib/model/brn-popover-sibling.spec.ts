import { brnMs } from '@spartan-ng/brain/core';
import { brnDefaultContext } from './brn-popover-context';
import {
	type BrnPopoverContext,
	type BrnPopoverEvent,
	type BrnPopoverState,
	type BrnPopoverStep,
	toBrnTriggerId,
} from './brn-popover-model';
import { initialBrnPopoverState, nextBrnPopoverState } from './brn-popover-transition';

const T1 = toBrnTriggerId('t1');
const T2 = toBrnTriggerId('t2');
const plain = brnDefaultContext(false);
const press: BrnPopoverEvent = { type: 'trigger-press', trigger: T1, input: 'mouse', action: 'activate' };
const enter: BrnPopoverEvent = { type: 'hover-enter', trigger: T1, delay: 300, via: 'hover', warm: false };
const hoverOpen: BrnPopoverEvent = { type: 'timer-elapsed', timer: 'hover-open', trigger: T1 };
const closeTimer: BrnPopoverEvent = { type: 'timer-elapsed', timer: 'hover-close', trigger: null };
const hovered = (closeDelay: number, trigger = T1): BrnPopoverEvent => ({
	type: 'trigger-unhighlighted',
	trigger,
	timing: closeDelay === 0 ? { kind: 'now' } : { kind: 'after-delay', closeDelay: brnMs(closeDelay) },
	cause: 'pointer-on-sibling',
});

function after(context: BrnPopoverContext, ...events: BrnPopoverEvent[]): BrnPopoverState {
	let state = initialBrnPopoverState(false, context);
	for (const event of events) state = nextBrnPopoverState(state, event, context).state;
	return state;
}

const send = (state: BrnPopoverState, event: BrnPopoverEvent): BrnPopoverStep =>
	nextBrnPopoverState(state, event, plain);

describe('a trigger whose parent menu saw the pointer on a sibling item', () => {
	it.each([
		{ name: 'pinned', opened: [press] },
		{ name: 'hover-opened', opened: [enter, hoverOpen] },
	])('closes a $name popup at once as sibling-open when its close delay is 0', ({ opened }) => {
		const closed = send(after(plain, ...opened), hovered(0));
		expect(closed.state.kind).toBe('closing');
		expect(closed.request?.reason).toBe('sibling-open');
		expect(closed.commands.filter((command) => command.type === 'focus')).toEqual([]);
	});

	it.each([
		{ name: 'pinned', opened: [press] },
		{ name: 'hover-opened', opened: [enter, hoverOpen] },
	])('closes a $name popup as sibling-open once its close delay ends', ({ opened }) => {
		const left = send(after(plain, ...opened), hovered(200));
		expect(left.state).toMatchObject({ kind: 'open', mode: { phase: 'leaving', endReason: 'sibling-open' } });
		expect(left.commands).toContainEqual({ type: 'start-timer', timer: 'hover-close', ms: 200, trigger: null });
		expect(left.request).toBeNull();

		const closed = send(left.state, closeTimer);
		expect(closed.state.kind).toBe('closing');
		expect(closed.request?.reason).toBe('sibling-open');
	});

	it('does not restart a close that already started', () => {
		const leaving = send(after(plain, press), hovered(200)).state;
		expect(send(leaving, hovered(200))).toEqual({ state: leaving, commands: [], request: null });
	});

	it('leaves a popup owned by another trigger open', () => {
		const open = after(plain, press);
		expect(send(open, hovered(200, T2))).toEqual({ state: open, commands: [], request: null });
	});

	it.each([
		{ name: 'a trigger press', opened: [press], since: 'trigger-press', returnsTo: 'pinned-by-trigger-press' },
		{
			name: 'an early click',
			opened: [enter, hoverOpen, press],
			since: 'early-click',
			returnsTo: 'pinned-by-early-click',
		},
		{
			name: 'a press in the popup',
			opened: [enter, hoverOpen, { type: 'popup-press' } as const],
			since: 'popup-press',
			returnsTo: 'pinned-by-popup-press',
		},
		{
			name: 'code',
			opened: [{ type: 'program-open', trigger: T1 } as const],
			since: 'program',
			returnsTo: 'pinned-by-program',
		},
	])(
		'keeps a popup that $name pinned pinned when the pointer comes back before the delay ends',
		({ opened, since, returnsTo }) => {
			const left = send(after(plain, ...opened), hovered(200));
			expect(left.state).toMatchObject({ mode: { phase: 'leaving', returnsTo, endReason: 'sibling-open' } });

			const back = send(left.state, enter);
			expect(back.state).toMatchObject({ kind: 'open', mode: { kind: 'pinned', since } });
			expect(back.commands).toContainEqual({ type: 'cancel-timer', timer: 'hover-close' });
			expect(back.request).toBeNull();
		},
	);
});
