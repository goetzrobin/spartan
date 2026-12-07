import { brnDefaultContext } from './brn-popover-context';
import { brnPopoverActiveTrigger, brnPopoverInstant, brnPopoverReason } from './brn-popover-derived';
import type { BrnPopoverContext, BrnPopoverEvent, BrnPopoverState, BrnPopoverStep } from './brn-popover-model';
import { toBrnTriggerId } from './brn-popover-model';
import { initialBrnPopoverState, nextBrnPopoverState } from './brn-popover-transition';

const T1 = toBrnTriggerId('t1');
const plain = brnDefaultContext(false);
const controlled = brnDefaultContext(true);

const press: BrnPopoverEvent = { type: 'trigger-press', trigger: T1, input: 'mouse' };
const itemPress: BrnPopoverEvent = { type: 'item-press' };
const releasedOutside: BrnPopoverEvent = { type: 'press-released-outside' };
const areaPress = (input: 'mouse' | 'touch' | 'keyboard'): BrnPopoverEvent => ({ type: 'area-press', input });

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

describe('item-press', () => {
	it('closes with the reason item-press and gives focus back to the trigger', () => {
		const { state, steps } = run(plain, [press, itemPress]);
		expect(state).toMatchObject({ kind: 'closing', reason: 'item-press', cause: 'dismissed' });
		expect(steps[1]?.request).toEqual({ open: false, reason: 'item-press', trigger: T1 });
		expect(steps[1]?.commands).toContainEqual({ type: 'focus', target: 'trigger', trigger: T1, input: 'mouse' });
		expect(brnPopoverReason(state)).toBe('item-press');
		expect(brnPopoverInstant(state)).toBeNull();
	});

	it('only asks to close while controlled, and closes with that reason once the parent agrees', () => {
		const opened = run(controlled, [press, { type: 'open-input', open: true }, itemPress]);
		expect(opened.steps[2]?.request).toEqual({ open: false, reason: 'item-press', trigger: T1 });
		expect(opened.state).toMatchObject({ kind: 'open' });
		const closed = nextBrnPopoverState(opened.state, { type: 'open-input', open: false }, controlled);
		expect(closed.state).toMatchObject({ kind: 'closing', reason: 'item-press' });
	});

	it('does nothing while closed or closing', () => {
		expect(run(plain, [itemPress]).steps[0]).toMatchObject({ commands: [], request: null });
		const closing = run(plain, [press, { type: 'escape-key' }, itemPress]);
		expect(closing.steps[2]).toMatchObject({ commands: [], request: null });
		expect(closing.state).toMatchObject({ kind: 'closing', reason: 'escape-key' });
	});
});

describe('press-released-outside', () => {
	it('closes with the reason cancel-open and gives focus back to the trigger', () => {
		const { state, steps } = run(plain, [press, releasedOutside]);
		expect(state).toMatchObject({ kind: 'closing', reason: 'cancel-open', cause: 'dismissed' });
		expect(steps[1]?.request).toEqual({ open: false, reason: 'cancel-open', trigger: T1 });
		expect(steps[1]?.commands).toContainEqual({ type: 'focus', target: 'trigger', trigger: T1, input: 'mouse' });
		expect(brnPopoverInstant(state)).toBeNull();
	});

	it('closes a popover a hover opened, and stops its hover timers', () => {
		const enter: BrnPopoverEvent = { type: 'hover-enter', trigger: T1, delay: 0, via: 'hover', warm: false };
		const { state, steps } = run(plain, [enter, releasedOutside]);
		expect(state).toMatchObject({ kind: 'closing', reason: 'cancel-open' });
		expect(steps[1]?.commands).toContainEqual({ type: 'cancel-timer', timer: 'patient-click' });
	});

	it('does nothing while closed', () => {
		expect(run(plain, [releasedOutside]).steps[0]).toMatchObject({ commands: [], request: null });
	});
});

describe('area-press', () => {
	it('opens owned by the area with the reason trigger-press and no trigger', () => {
		const { state, steps } = run(plain, [areaPress('mouse')]);
		expect(state).toMatchObject({
			kind: 'open',
			owner: { kind: 'area', trigger: null, input: 'mouse' },
			mode: { kind: 'pinned', since: 'trigger-press' },
		});
		expect(steps[0]?.request).toEqual({ open: true, reason: 'trigger-press', trigger: null });
		expect(steps[0]?.commands).toContainEqual({
			type: 'focus',
			target: 'popup-initial',
			trigger: null,
			input: 'mouse',
		});
		expect(brnPopoverActiveTrigger(state)).toBeNull();
	});

	it('passes the press input on, so a touch press keeps focus off the first control', () => {
		const { steps } = run(plain, [areaPress('touch')]);
		expect(steps[0]?.commands).toContainEqual({
			type: 'focus',
			target: 'popup-initial',
			trigger: null,
			input: 'touch',
		});
	});

	it('gives focus back to the element focused before it opened when it closes', () => {
		const { steps } = run(plain, [areaPress('keyboard'), { type: 'escape-key' }]);
		expect(steps[1]?.request).toEqual({ open: false, reason: 'escape-key', trigger: null });
		expect(steps[1]?.commands).toContainEqual({
			type: 'focus',
			target: 'before-open',
			trigger: null,
			input: 'keyboard',
		});
	});

	it('only asks to open while controlled, and opens owned by the area once the parent agrees', () => {
		const asked = run(controlled, [areaPress('mouse')]);
		expect(asked.steps[0]?.request).toEqual({ open: true, reason: 'trigger-press', trigger: null });
		expect(asked.state).toMatchObject({ kind: 'closed', openRequested: { kind: 'area', input: 'mouse' } });
		const opened = nextBrnPopoverState(asked.state, { type: 'open-input', open: true }, controlled);
		expect(opened.state).toMatchObject({
			kind: 'open',
			owner: { kind: 'area' },
			mode: { kind: 'pinned', since: 'trigger-press' },
		});
	});

	it('keeps an open popover as it is, and reopens a closing one', () => {
		const again = run(plain, [areaPress('mouse'), areaPress('mouse')]);
		expect(again.steps[1]).toMatchObject({ commands: [], request: null });
		const reopened = run(plain, [areaPress('mouse'), { type: 'escape-key' }, areaPress('touch')]);
		expect(reopened.state).toMatchObject({ kind: 'open', owner: { kind: 'area', input: 'touch' } });
		expect(reopened.steps[2]?.request).toEqual({ open: true, reason: 'trigger-press', trigger: null });
	});

	it('leaves no last trigger behind once closed', () => {
		const { state } = run(plain, [areaPress('mouse'), { type: 'escape-key' }, { type: 'exit-finished' }]);
		expect(state).toMatchObject({ kind: 'closed', lastTrigger: null, lastReason: 'escape-key' });
	});
});

describe('trigger removal, by the triggerRemoved option', () => {
	it('keeps the popover open when the owning trigger goes, and gives focus back on close [ng-11]', () => {
		const keep: BrnPopoverContext = { ...plain, ownerRemoved: 'keep' };
		const { state, steps } = run(keep, [press, { type: 'trigger-removed', trigger: T1 }, { type: 'close-press' }]);
		expect(steps[1]).toMatchObject({ state: { kind: 'open' }, commands: [], request: null });
		expect(steps[1]?.state).toMatchObject({ owner: { kind: 'program', trigger: null, removed: T1 } });
		expect(state).toMatchObject({ kind: 'closing', reason: 'close-press' });
		expect(steps[2]?.commands).toContainEqual({ type: 'focus', target: 'before-open', trigger: null, input: null });
	});

	it('closes with the reason none when the owning trigger goes and the option is close', () => {
		const close: BrnPopoverContext = { ...plain, ownerRemoved: 'close' };
		const { state, steps } = run(close, [press, { type: 'trigger-removed', trigger: T1 }]);
		expect(state).toMatchObject({ kind: 'closing', reason: 'none' });
		expect(steps[1]?.request).toEqual({ open: false, reason: 'none', trigger: T1 });
	});

	it('keeps it open when a trigger that does not own it goes, whatever the option', () => {
		const close: BrnPopoverContext = { ...plain, ownerRemoved: 'close' };
		const other = toBrnTriggerId('t2');
		const { state } = run(close, [press, { type: 'trigger-removed', trigger: other }]);
		expect(state).toMatchObject({ kind: 'open', owner: { kind: 'trigger', trigger: T1 } });
	});
});

describe('a controlled reopen asked for while closing', () => {
	const closing = run(controlled, [
		{ type: 'open-input', open: true },
		{ type: 'escape-key' },
		{ type: 'open-input', open: false },
	]).state;

	it('remembers the area that asked, and opens owned by it once the parent agrees', () => {
		expect(closing).toMatchObject({ kind: 'closing', openRequested: null });
		const asked = nextBrnPopoverState(closing, areaPress('touch'), controlled);
		expect(asked.request).toEqual({ open: true, reason: 'trigger-press', trigger: null });
		expect(asked.state).toMatchObject({ kind: 'closing', openRequested: { kind: 'area', input: 'touch' } });
		const opened = nextBrnPopoverState(asked.state, { type: 'open-input', open: true }, controlled);
		expect(opened.state).toMatchObject({ kind: 'open', owner: { kind: 'area', input: 'touch' } });
		expect(opened.commands).toContainEqual({ type: 'focus', target: 'popup-initial', trigger: null, input: 'touch' });
	});

	it('remembers the trigger and the input that pressed it', () => {
		const keyboard: BrnPopoverEvent = { type: 'trigger-press', trigger: T1, input: 'keyboard' };
		const asked = nextBrnPopoverState(closing, keyboard, controlled);
		expect(asked.state).toMatchObject({ kind: 'closing', openRequested: { kind: 'trigger', trigger: T1 } });
		const opened = nextBrnPopoverState(asked.state, { type: 'open-input', open: true }, controlled);
		expect(opened.state).toMatchObject({ kind: 'open', owner: { kind: 'trigger', trigger: T1 } });
		expect(opened.commands).toContainEqual({ type: 'focus', target: 'popup-initial', trigger: T1, input: 'keyboard' });
	});

	it('keeps the request when the exit ends before the parent answers', () => {
		const asked = nextBrnPopoverState(closing, areaPress('touch'), controlled);
		const closed = nextBrnPopoverState(asked.state, { type: 'exit-finished' }, controlled);
		expect(closed.state).toMatchObject({ kind: 'closed', openRequested: { kind: 'area', input: 'touch' } });
		const opened = nextBrnPopoverState(closed.state, { type: 'open-input', open: true }, controlled);
		expect(opened.state).toMatchObject({ kind: 'open', owner: { kind: 'area', input: 'touch' } });
	});
});
