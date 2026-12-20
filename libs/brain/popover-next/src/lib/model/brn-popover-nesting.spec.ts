import { brnMs } from '@spartan-ng/brain/core';
import { type BrnPopoverChildrenState, nextBrnPopoverChildren } from './brn-popover-children';
import { BRN_NO_BUBBLES, brnDefaultContext } from './brn-popover-context';
import {
	type BrnPopoverCommand,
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
const parent: BrnPopoverContext = { ...plain, hasChildren: true };
const press: BrnPopoverEvent = { type: 'trigger-press', trigger: T1, input: 'mouse', action: 'activate' };
const enter: BrnPopoverEvent = { type: 'hover-enter', trigger: T1, delay: 300, via: 'hover', warm: false };
const hoverOpen: BrnPopoverEvent = { type: 'timer-elapsed', timer: 'hover-open', trigger: T1 };

function after(context: BrnPopoverContext, ...events: BrnPopoverEvent[]): BrnPopoverState {
	let state = initialBrnPopoverState(false, context);
	for (const event of events) state = nextBrnPopoverState(state, event, context).state;
	return state;
}

function step(context: BrnPopoverContext, state: BrnPopoverState, event: BrnPopoverEvent): BrnPopoverStep {
	return nextBrnPopoverState(state, event, context);
}

function of<Type extends BrnPopoverCommand['type']>(
	commands: readonly BrnPopoverCommand[],
	type: Type,
): Extract<BrnPopoverCommand, { type: Type }>[] {
	return commands.filter((command): command is Extract<BrnPopoverCommand, { type: Type }> => command.type === type);
}

describe('a popover with children', () => {
	it('releases its children as closed when it closes for any reason but an item press', () => {
		const closed = step(parent, after(parent, press), { type: 'escape-key' });
		expect(of(closed.commands, 'release-children')).toEqual([
			{ type: 'release-children', as: 'parent-closed', release: { kind: 'asked', reason: 'escape-key' } },
		]);
		expect(closed.commands.map((command) => command.type).slice(0, 2)).toEqual(['leave-tree', 'release-children']);
	});

	it('releases its children as an item press when an item press closes it', () => {
		const closed = step(parent, after(parent, press), { type: 'item-press' });
		expect(of(closed.commands, 'release-children')).toEqual([
			{ type: 'release-children', as: 'parent-item-press', release: { kind: 'asked', reason: 'item-press' } },
		]);
	});

	it('releases its children without a reason when its open input closes it unasked', () => {
		const closed = step(parent, after(parent, press), { type: 'open-input', open: false });
		expect(of(closed.commands, 'release-children')).toEqual([
			{ type: 'release-children', as: 'parent-closed', release: { kind: 'unasked' } },
		]);
	});

	it('releases nothing when it has no children', () => {
		const closed = step(plain, after(plain, press), { type: 'escape-key' });
		expect(of(closed.commands, 'release-children')).toEqual([]);
	});

	it('releases nothing when it is destroyed while open', () => {
		const destroyed = step(parent, after(parent, press), { type: 'destroyed' });
		expect(of(destroyed.commands, 'release-children')).toEqual([]);
	});
});

describe('a popover that bubbles events to its parent', () => {
	it('closes on Escape and bubbles it when bubbles.escapeKey is set', () => {
		const context = { ...plain, bubbles: { ...BRN_NO_BUBBLES, escapeKey: true } };
		const closed = step(context, after(context, press), { type: 'escape-key' });
		expect(closed.state.kind).toBe('closing');
		expect(closed.request?.reason).toBe('escape-key');
		expect(of(closed.commands, 'bubble')).toEqual([{ type: 'bubble', event: { type: 'escape-key' } }]);
	});

	it('closes on Escape without bubbling by default', () => {
		const closed = step(plain, after(plain, press), { type: 'escape-key' });
		expect(of(closed.commands, 'bubble')).toEqual([]);
	});

	it('bubbles no Escape it does not close on', () => {
		const context = { ...plain, closeOnEscape: false, bubbles: { ...BRN_NO_BUBBLES, escapeKey: true } };
		const kept = step(context, after(context, press), { type: 'escape-key' });
		expect(kept.state.kind).toBe('open');
		expect(kept.commands).toEqual([]);
	});

	it('closes on an item press without moving focus and bubbles it when bubbles.itemPress is set', () => {
		const context = { ...plain, bubbles: { ...BRN_NO_BUBBLES, itemPress: true } };
		const closed = step(context, after(context, press), { type: 'item-press' });
		expect(closed.request?.reason).toBe('item-press');
		expect(of(closed.commands, 'focus')).toEqual([]);
		expect(of(closed.commands, 'bubble')).toEqual([{ type: 'bubble', event: { type: 'item-press' } }]);
	});

	it('returns focus on an item press that does not bubble', () => {
		const closed = step(plain, after(plain, press), { type: 'item-press' });
		expect(of(closed.commands, 'focus')).toHaveLength(1);
		expect(of(closed.commands, 'bubble')).toEqual([]);
	});

	it('only bubbles a Tab from its popup when bubbles.popupTab is set, and stays open', () => {
		const context = { ...plain, bubbles: { ...BRN_NO_BUBBLES, popupTab: true } };
		const open = after(context, press);
		const tabbed = step(context, open, { type: 'popup-tab', backward: false });
		expect(tabbed).toEqual({
			state: open,
			commands: [{ type: 'bubble', event: { type: 'popup-tab', backward: false } }],
			request: null,
		});
	});

	it('does not bubble a backward Tab from its popup: it closes and focuses its own trigger', () => {
		const context = { ...plain, bubbles: { ...BRN_NO_BUBBLES, popupTab: true } };
		const closed = step(context, after(context, press), { type: 'popup-tab', backward: true });
		expect(of(closed.commands, 'bubble')).toEqual([]);
		expect(closed.request).toEqual({ open: false, reason: 'focus-out', trigger: T1 });
		expect(of(closed.commands, 'focus')).toMatchObject([{ target: 'trigger', trigger: T1 }]);
	});
});

describe('a Tab out of the popup', () => {
	it('closes with focus-out and focuses the element after the trigger when going forward', () => {
		const closed = step(plain, after(plain, press), { type: 'popup-tab', backward: false });
		expect(closed.request?.reason).toBe('focus-out');
		expect(of(closed.commands, 'focus')).toEqual([
			{ type: 'focus', target: 'after-trigger', when: 'always', trigger: T1, source: expect.anything() },
		]);
	});

	it('closes with focus-out and focuses the trigger when going backward', () => {
		const closed = step(plain, after(plain, press), { type: 'popup-tab', backward: true });
		expect(closed.request?.reason).toBe('focus-out');
		expect(of(closed.commands, 'focus')).toMatchObject([{ target: 'trigger', trigger: T1 }]);
	});

	it('focuses the trigger target even going forward when no trigger owns the popup', () => {
		const open = after(plain, { type: 'area-press', input: 'keyboard' });
		const closed = step(plain, open, { type: 'popup-tab', backward: false });
		expect(of(closed.commands, 'focus')).toMatchObject([{ target: 'trigger', trigger: null }]);
	});

	it('moves focus to the trigger going backward when the close is taken, and leaves it when the close is refused', () => {
		const focus = { type: 'focus', target: 'trigger', when: 'always', trigger: T1, source: { kind: 'tab' } };
		const closed = step(plain, after(plain, press), { type: 'popup-tab', backward: true });
		expect(closed.state.kind).toBe('closing');
		expect(of(closed.commands, 'focus')).toEqual([focus]);
		expect(closed.request === null ? null : closed.refused).toMatchObject({ kind: 'step', commands: [] });
	});

	it('moves focus to the trigger going backward while a controlled root still decides on the close', () => {
		const controlled: BrnPopoverContext = { ...plain, controlled: true };
		const open = initialBrnPopoverState(true, controlled);
		const asked = step(controlled, open, { type: 'popup-tab', backward: true });
		expect(asked.state.kind).toBe('open');
		expect(asked.request).toMatchObject({ open: false, reason: 'focus-out' });
		expect(asked.commands).toEqual([
			{ type: 'focus', target: 'trigger', when: 'always', trigger: null, source: { kind: 'tab' } },
		]);
	});

	it('closes even when the popup traps focus', () => {
		const trapping: BrnPopoverContext = { ...plain, modal: 'trap-focus' };
		const closed = step(trapping, after(trapping, press), { type: 'popup-tab', backward: false });
		expect(closed.state.kind).toBe('closing');
	});
});

describe('a trigger that loses its highlight', () => {
	const unhighlighted = (trigger = T1): BrnPopoverEvent => ({
		type: 'trigger-unhighlighted',
		trigger,
		closeDelay: brnMs(200),
	});

	it('closes a hover-opened popup after its close delay', () => {
		const left = step(plain, after(plain, enter, hoverOpen), unhighlighted());
		expect(left.state).toMatchObject({ kind: 'open', mode: { kind: 'hovering', phase: 'leaving' } });
		expect(of(left.commands, 'start-timer')).toEqual([
			{ type: 'start-timer', timer: 'hover-close', ms: 200, trigger: null },
		]);
	});

	it('closes a pinned popup at once, without moving focus', () => {
		const closed = step(plain, after(plain, press), unhighlighted());
		expect(closed.state.kind).toBe('closing');
		expect(closed.request?.reason).toBe('none');
		expect(of(closed.commands, 'focus')).toEqual([]);
	});

	it('leaves a popup owned by another trigger open', () => {
		const open = after(plain, press);
		expect(step(plain, open, unhighlighted(T2))).toEqual({ state: open, commands: [], request: null });
	});

	it('forgets a pending hover open of its own trigger, and keeps one of another', () => {
		const pending = after(plain, enter);
		expect(step(plain, pending, unhighlighted()).state).toMatchObject({ kind: 'closed', pendingOpen: null });
		expect(step(plain, pending, unhighlighted(T2)).state).toBe(pending);
	});
});

describe('a trigger whose parent menu saw the pointer on a sibling item', () => {
	const hovered = (trigger = T1): BrnPopoverEvent => ({ type: 'sibling-hovered', trigger, closeDelay: brnMs(200) });

	it('closes a pinned popup at once as sibling-open, without moving focus', () => {
		const closed = step(plain, after(plain, press), hovered());
		expect(closed.state.kind).toBe('closing');
		expect(closed.request?.reason).toBe('sibling-open');
		expect(of(closed.commands, 'focus')).toEqual([]);
	});

	it('closes a hover-opened popup after its close delay, as a lost highlight does', () => {
		const left = step(plain, after(plain, enter, hoverOpen), hovered());
		expect(left).toEqual(
			step(plain, after(plain, enter, hoverOpen), {
				type: 'trigger-unhighlighted',
				trigger: T1,
				closeDelay: brnMs(200),
			}),
		);
	});

	it('leaves a popup owned by another trigger open', () => {
		const open = after(plain, press);
		expect(step(plain, open, hovered(T2))).toEqual({ state: open, commands: [], request: null });
	});
});

describe('the children of a popover', () => {
	const none: BrnPopoverChildrenState<string> = { kind: 'none' };

	it('adds a child once and removes it again', () => {
		const one = nextBrnPopoverChildren(none, { type: 'child-added', child: 'a' }).state;
		expect(one).toEqual({ kind: 'some', children: ['a'] });
		expect(nextBrnPopoverChildren(one, { type: 'child-added', child: 'a' }).state).toEqual(one);
		const two = nextBrnPopoverChildren(one, { type: 'child-added', child: 'b' }).state;
		expect(two).toEqual({ kind: 'some', children: ['a', 'b'] });
		expect(nextBrnPopoverChildren(two, { type: 'child-removed', child: 'a' }).state).toEqual({
			kind: 'some',
			children: ['b'],
		});
		expect(nextBrnPopoverChildren(one, { type: 'child-removed', child: 'a' })).toEqual({
			state: none,
			commands: [],
			result: null,
		});
	});
});
