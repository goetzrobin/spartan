import { brnMs } from '@spartan-ng/brain/core';
import { brnDefaultContext } from './brn-popover-context';
import { brnPopoverActiveTrigger, brnPopoverInstant } from './brn-popover-derived';
import type { BrnPopoverContext, BrnPopoverEvent, BrnPopoverState, BrnPopoverStep } from './brn-popover-model';
import { toBrnTriggerId } from './brn-popover-model';
import { brnPopoverReason } from './brn-popover-reason';
import { initialBrnPopoverState, nextBrnPopoverState } from './brn-popover-transition';

const T1 = toBrnTriggerId('t1');
const plain = brnDefaultContext(false);
const controlled = brnDefaultContext(true);

const press: BrnPopoverEvent = {
	type: 'trigger-press',
	trigger: T1,
	input: 'mouse',
	action: 'activate',
	release: 'consumed',
};
const itemPress: BrnPopoverEvent = { type: 'item-press' };
const releasedOutside: BrnPopoverEvent = { type: 'press-released-outside' };
const areaPress = (input: 'mouse' | 'touch' | 'keyboard'): BrnPopoverEvent => ({
	type: 'area-press',
	input,
	releaseDelay: brnMs(500),
});

function run(context: BrnPopoverContext, events: readonly BrnPopoverEvent[], from?: BrnPopoverState) {
	let state: BrnPopoverState = from ?? initialBrnPopoverState(false, context);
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
		expect(steps[1]?.commands).toContainEqual({
			type: 'focus',
			target: 'trigger',
			when: 'always',
			trigger: T1,
			source: { kind: 'trigger', gesture: { kind: 'press', input: 'mouse', action: 'activate' } },
			ring: 'browser',
		});
		expect(brnPopoverReason(state)).toBe('item-press');
		expect(brnPopoverInstant(state, 'press-popup')).toBeNull();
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

describe('close-press with the reason item-press, as an owner reports a pick from its list', () => {
	const pick: BrnPopoverEvent = { type: 'close-press', reason: 'item-press' };
	const nested: BrnPopoverContext = { ...plain, bubbles: { ...plain.bubbles, itemPress: true } };

	it('closes with the reason item-press and gives focus back to the trigger', () => {
		const { state, steps } = run(plain, [press, pick]);
		expect(state).toMatchObject({ kind: 'closing', reason: 'item-press', cause: 'dismissed' });
		expect(steps[1]?.request).toEqual({ open: false, reason: 'item-press', trigger: T1 });
		expect(steps[1]?.commands).toContainEqual({
			type: 'focus',
			target: 'trigger',
			when: 'always',
			trigger: T1,
			source: { kind: 'trigger', gesture: { kind: 'press', input: 'mouse', action: 'activate' } },
			ring: 'browser',
		});
		expect(brnPopoverReason(state)).toBe('item-press');
	});

	it('closes only its own popover: unlike an item press inside a nested menu, it never bubbles', () => {
		const { state, steps } = run(nested, [press, pick]);
		expect(state).toMatchObject({ kind: 'closing', reason: 'item-press' });
		expect(steps[1]?.commands.map((command) => command.type)).not.toContain('bubble');
		expect(run(nested, [press, itemPress]).steps[1]?.commands.map((command) => command.type)).toContain('bubble');
	});

	it('only asks to close while controlled, and closes with that reason once the parent agrees', () => {
		const opened = run(controlled, [press, { type: 'open-input', open: true }, pick]);
		expect(opened.steps[2]?.request).toEqual({ open: false, reason: 'item-press', trigger: T1 });
		expect(opened.state).toMatchObject({ kind: 'open' });
		const closed = nextBrnPopoverState(opened.state, { type: 'open-input', open: false }, controlled);
		expect(closed.state).toMatchObject({ kind: 'closing', reason: 'item-press' });
	});
});

describe('program-close', () => {
	it('names the trigger the popup is open from, as Base UI fills in the active trigger', () => {
		const { steps } = run(plain, [press, { type: 'program-close' }]);
		expect(steps[1]?.request).toEqual({ open: false, reason: 'imperative-action', trigger: T1 });
	});

	it('names no trigger once the trigger it was open from has gone', () => {
		const { steps } = run(plain, [press, { type: 'trigger-removed', trigger: T1 }, { type: 'program-close' }]);
		expect(steps[2]?.request).toEqual({ open: false, reason: 'imperative-action', trigger: null });
	});
});

describe('press-released-outside', () => {
	it('keeps open a popover a click opened, as the click already used up its release', () => {
		const { state, steps } = run(plain, [press, releasedOutside]);
		expect(state).toMatchObject({ kind: 'open', owner: { kind: 'trigger', release: 'consumed' } });
		expect(steps[1]).toMatchObject({ commands: [], request: null });
	});

	it('closes with the reason cancel-open and gives focus back to the trigger', () => {
		const enter: BrnPopoverEvent = { type: 'hover-enter', trigger: T1, delay: 0, via: 'hover', warm: false };
		const { state, steps } = run(plain, [enter, releasedOutside]);
		expect(state).toMatchObject({ kind: 'closing', reason: 'cancel-open', cause: 'dismissed' });
		expect(steps[1]?.request).toEqual({ open: false, reason: 'cancel-open', trigger: T1 });
		expect(steps[1]?.commands).toContainEqual({
			type: 'focus',
			target: 'trigger',
			when: 'always',
			trigger: T1,
			source: { kind: 'trigger', gesture: { kind: 'hover', via: 'hover', warm: false } },
			ring: 'browser',
		});
		expect(brnPopoverInstant(state, 'press-popup')).toBeNull();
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
			when: 'always',
			trigger: null,
			source: { kind: 'area', input: 'mouse' },
		});
		expect(brnPopoverActiveTrigger(state)).toBeNull();
	});

	it('passes the press input on, so a touch press keeps focus off the first control', () => {
		const { steps } = run(plain, [areaPress('touch')]);
		expect(steps[0]?.commands).toContainEqual({
			type: 'focus',
			target: 'popup-initial',
			when: 'always',
			trigger: null,
			source: { kind: 'area', input: 'touch' },
		});
	});

	it('gives focus back to the element focused before it opened when it closes', () => {
		const { steps } = run(plain, [areaPress('keyboard'), { type: 'escape-key' }]);
		expect(steps[1]?.request).toEqual({ open: false, reason: 'escape-key', trigger: null });
		expect(steps[1]?.commands).toContainEqual({
			type: 'focus',
			target: 'before-open',
			when: 'always',
			trigger: null,
			source: { kind: 'area', input: 'keyboard' },
			ring: 'shown',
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
		expect(again.steps[1]).toMatchObject({
			commands: [{ type: 'start-timer', timer: 'area-release', ms: 500, trigger: null }],
			request: null,
		});
		expect(again.state).toMatchObject({ kind: 'open', owner: { kind: 'area', release: 'waiting' } });
		const reopened = run(plain, [areaPress('mouse'), { type: 'escape-key' }, areaPress('touch')]);
		expect(reopened.state).toMatchObject({ kind: 'open', owner: { kind: 'area', input: 'touch' } });
		expect(reopened.steps[2]?.request).toEqual({ open: true, reason: 'trigger-press', trigger: null });
	});

	it('leaves no last trigger behind once closed', () => {
		const { state } = run(plain, [areaPress('mouse'), { type: 'escape-key' }, { type: 'exit-finished' }]);
		expect(state).toMatchObject({ kind: 'closed', lastTrigger: null, lastClose: { reason: 'escape-key' } });
	});
});

describe('trigger removal, by the triggerRemoved option', () => {
	it('keeps the popover open when the owning trigger goes, and gives focus back on close [ng-11]', () => {
		const keep: BrnPopoverContext = { ...plain, ownerRemoved: 'keep' };
		const { state, steps } = run(keep, [
			press,
			{ type: 'trigger-removed', trigger: T1 },
			{ type: 'close-press', reason: 'close-press' },
		]);
		expect(steps[1]).toMatchObject({
			state: { kind: 'open' },
			commands: [{ type: 'owner-changed', change: { kind: 'unowned-open' } }],
			request: null,
		});
		expect(steps[1]?.state).toMatchObject({ owner: { kind: 'program', trigger: null, removed: T1 } });
		expect(state).toMatchObject({ kind: 'closing', reason: 'close-press' });
		expect(steps[2]?.commands).toContainEqual({
			type: 'focus',
			target: 'before-open',
			when: 'always',
			trigger: null,
			source: null,
			ring: 'browser',
		});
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
		expect(opened.commands).toContainEqual({
			type: 'focus',
			target: 'popup-initial',
			when: 'always',
			trigger: null,
			source: { kind: 'area', input: 'touch' },
		});
	});

	it('remembers the trigger and the input that pressed it', () => {
		const keyboard: BrnPopoverEvent = {
			type: 'trigger-press',
			trigger: T1,
			input: 'keyboard',
			action: 'activate',
			release: 'consumed',
		};
		const asked = nextBrnPopoverState(closing, keyboard, controlled);
		expect(asked.state).toMatchObject({ kind: 'closing', openRequested: { kind: 'trigger', trigger: T1 } });
		const opened = nextBrnPopoverState(asked.state, { type: 'open-input', open: true }, controlled);
		expect(opened.state).toMatchObject({ kind: 'open', owner: { kind: 'trigger', trigger: T1 } });
		expect(opened.commands).toContainEqual({
			type: 'focus',
			target: 'popup-initial',
			when: 'always',
			trigger: T1,
			source: { kind: 'trigger', gesture: { kind: 'press', input: 'keyboard', action: 'activate' } },
		});
	});

	it('keeps the request when the exit ends before the parent answers', () => {
		const asked = nextBrnPopoverState(closing, areaPress('touch'), controlled);
		const closed = nextBrnPopoverState(asked.state, { type: 'exit-finished' }, controlled);
		expect(closed.state).toMatchObject({ kind: 'closed', openRequested: { kind: 'area', input: 'touch' } });
		const opened = nextBrnPopoverState(closed.state, { type: 'open-input', open: true }, controlled);
		expect(opened.state).toMatchObject({ kind: 'open', owner: { kind: 'area', input: 'touch' } });
	});
});

describe('a recorded request that no longer holds', () => {
	const T2 = toBrnTriggerId('t2');
	const askedWhileClosed = run(controlled, [press]).state;
	const askedWhileClosing = run(controlled, [
		{ type: 'open-input', open: true },
		{ type: 'escape-key' },
		{ type: 'open-input', open: false },
		press,
	]).state;

	describe.each([
		['closed', askedWhileClosed],
		['closing', askedWhileClosing],
	] as const)('while %s', (kind, asked) => {
		const after = (event: BrnPopoverEvent) => nextBrnPopoverState(asked, event, controlled).state;

		it('is recorded for the pressed trigger', () => {
			expect(asked).toMatchObject({ kind, openRequested: { kind: 'trigger', trigger: T1 } });
		});

		it('is dropped by close(), so a later [open]=true opens without that trigger', () => {
			const closed = after({ type: 'program-close' });
			expect(closed).toMatchObject({ kind, openRequested: null });
			const opened = nextBrnPopoverState(closed, { type: 'open-input', open: true }, controlled).state;
			expect(opened).toMatchObject({ kind: 'open', owner: { kind: 'program', trigger: null } });
		});

		it('is dropped when the parent answers no', () => {
			expect(after({ type: 'open-input', open: false })).toMatchObject({ kind, openRequested: null });
		});

		it('is dropped when its trigger is removed, disabled or recycled for another row', () => {
			expect(after({ type: 'trigger-removed', trigger: T1 })).toMatchObject({ openRequested: null });
			expect(after({ type: 'trigger-disabled', trigger: T1 })).toMatchObject({ openRequested: null });
			expect(after({ type: 'trigger-recycled', trigger: T1, kept: false })).toMatchObject({ openRequested: null });
		});

		it('stays when another trigger goes, or its own element is kept for the same row', () => {
			expect(after({ type: 'trigger-removed', trigger: T2 })).toMatchObject({ openRequested: { trigger: T1 } });
			expect(after({ type: 'trigger-disabled', trigger: T2 })).toMatchObject({ openRequested: { trigger: T1 } });
			expect(after({ type: 'trigger-recycled', trigger: T1, kept: true })).toMatchObject({
				openRequested: { trigger: T1 },
			});
		});

		it('follows its trigger when the trigger is renamed', () => {
			const renamed = after({ type: 'trigger-renamed', from: T1, to: T2 });
			expect(renamed).toMatchObject({ kind, openRequested: { kind: 'trigger', trigger: T2 } });
		});
	});
});

describe('a popover created open', () => {
	const created = run(plain, [{ type: 'created-open' }]).state;

	it('records the open and opens once its parts have settled, on the trigger it is given', () => {
		expect(created).toMatchObject({ kind: 'closed', openRequested: { kind: 'program', trigger: null } });
		const step = nextBrnPopoverState(created, { type: 'parts-settled', trigger: T1 }, plain);
		expect(step.state).toMatchObject({ kind: 'open', owner: { kind: 'program', trigger: T1 } });
		expect(step.request).toBeNull();
		expect(step.commands.slice(0, 2)).toEqual([{ type: 'remember-focus' }, { type: 'mount-view' }]);
	});

	it('stays closed when the parent sets open to false, or close() runs, before the parts settle [root-2]', () => {
		const settled = { type: 'parts-settled', trigger: T1 } as const;
		for (const event of [{ type: 'open-input', open: false }, { type: 'program-close' }] as const) {
			const { state, steps } = run(plain, [event, settled], created);
			expect(state).toMatchObject({ kind: 'closed', openRequested: null });
			expect(steps[1]).toMatchObject({ commands: [], request: null });
		}
	});

	it('does nothing on parts-settled when no open was recorded', () => {
		expect(run(plain, [{ type: 'parts-settled', trigger: T1 }]).steps[0]).toMatchObject({ commands: [] });
	});
});

describe('owner-open and owner-close', () => {
	it.each(['input-change', 'input-press', 'list-navigation'] as const)(
		'opens with the reason %s the owner part gave, without naming a trigger',
		(reason) => {
			const { state, steps } = run(plain, [{ type: 'owner-open', reason, trigger: null }]);
			expect(state).toMatchObject({ kind: 'open' });
			expect(steps[0]?.request).toEqual({ open: true, reason, trigger: null });
		},
	);

	it('only asks to open while controlled, with the reason the owner part gave', () => {
		const { state, steps } = run(controlled, [{ type: 'owner-open', reason: 'input-change', trigger: null }]);
		expect(state).toMatchObject({ kind: 'closed' });
		expect(steps[0]?.request).toEqual({ open: true, reason: 'input-change', trigger: null });
	});

	it('opens again with the owner reason while the popup closes', () => {
		const { state, steps } = run(plain, [
			press,
			{ type: 'escape-key' },
			{ type: 'owner-open', reason: 'input-change', trigger: null },
		]);
		expect(state).toMatchObject({ kind: 'open' });
		expect(steps[2]?.request).toEqual({ open: true, reason: 'input-change', trigger: null });
	});

	it('does nothing to a popup that is already open', () => {
		const { state, steps } = run(plain, [press, { type: 'owner-open', reason: 'input-press', trigger: null }]);
		expect(state).toMatchObject({ kind: 'open' });
		expect(steps[1]).toMatchObject({ commands: [], request: null });
	});

	it.each(['input-clear', 'none'] as const)('closes with the reason %s the owner part gave', (reason) => {
		const { state, steps } = run(plain, [press, { type: 'owner-close', reason }]);
		expect(state).toMatchObject({ kind: 'closing', reason, cause: 'dismissed' });
		expect(steps[1]?.request).toEqual({ open: false, reason, trigger: T1 });
		expect(brnPopoverReason(state)).toBe(reason);
	});

	it('does nothing to a closed popup', () => {
		expect(run(plain, [{ type: 'owner-close', reason: 'input-clear' }]).steps[0]).toMatchObject({
			commands: [],
			request: null,
		});
	});
});
