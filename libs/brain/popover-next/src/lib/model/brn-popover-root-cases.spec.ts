import { brnMs } from '@spartan-ng/brain/core';
import { brnDefaultContext } from './brn-popover-context';
import { brnPopoverActiveTrigger, brnPopoverPressOpened, brnPopoverTriggerStatus } from './brn-popover-derived';
import type { BrnPopoverContext, BrnPopoverEvent, BrnPopoverState, BrnPopoverStep } from './brn-popover-model';
import { toBrnTriggerId } from './brn-popover-model';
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
const hoverNow: BrnPopoverEvent = { type: 'hover-enter', trigger: T1, delay: 0, via: 'hover', warm: false };
const popupEnter: BrnPopoverEvent = { type: 'hover-enter', trigger: T1, delay: 0, via: 'hover', warm: false };
const popupLeave: BrnPopoverEvent = {
	type: 'hover-leave',
	closeDelay: brnMs(0),
	from: { kind: 'popup' },
	via: 'hover',
};
const closeTimer: BrnPopoverEvent = { type: 'timer-elapsed', timer: 'hover-close', trigger: null };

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

function completions(steps: readonly BrnPopoverStep[]) {
	return steps.flatMap((step) => step.commands.filter((command) => command.type === 'emit-change-complete'));
}

describe('a hover out of the popup', () => {
	it('does not close a popup opened by code [root-11]', () => {
		const { state, steps } = run(plain, [{ type: 'program-open', trigger: null }, popupLeave]);
		expect(state).toMatchObject({ kind: 'open', mode: { kind: 'pinned', since: 'program' } });
		expect(steps[1]?.request).toBeNull();
	});

	it('does not close a popup open from the start without a trigger hover [root-17]', () => {
		const { state, steps } = run(plain, [{ type: 'open-input', open: true }, popupLeave]);
		expect(state).toMatchObject({ kind: 'open', mode: { kind: 'pinned', since: 'program' } });
		expect(steps[1]?.request).toBeNull();
	});

	it('closes a popup its trigger opened by hover, after the close delay [root-12]', () => {
		const { state, steps } = run(plain, [hoverNow, popupEnter, popupLeave]);
		expect(state).toMatchObject({ kind: 'open', mode: { kind: 'hovering', phase: 'leaving' } });
		expect(steps[2]?.commands).toContainEqual({ type: 'start-timer', timer: 'hover-close', ms: 0, trigger: null });
		const closed = nextBrnPopoverState(state, closeTimer, plain);
		expect(closed.state).toMatchObject({ kind: 'closing', reason: 'trigger-hover', cause: 'hover-ended' });
		expect(closed.request).toEqual({ open: false, reason: 'trigger-hover', trigger: T1 });
	});
});

describe('holding removal', () => {
	it('unmounts on a later normal close after a held close and a reopen by the trigger [root-22]', () => {
		const held = run(plain, [press, press, { type: 'hold', close: 1 }]);
		expect(held.state).toMatchObject({ kind: 'closing', reason: 'trigger-press', exit: 'hold' });
		const { state, steps } = run(plain, [press, press, { type: 'exit-finished' }], held.state);
		expect(steps[0]?.state).toMatchObject({ kind: 'open', owner: { kind: 'trigger', trigger: T1 } });
		expect(steps[1]?.state).toMatchObject({ kind: 'closing', exit: 'unmount' });
		expect(state).toMatchObject({ kind: 'closed' });
		expect(steps[2]?.commands.map((command) => command.type)).toEqual([
			'stop-positioning',
			'unmount-view',
			'emit-change-complete',
			'owner-changed',
		]);
	});

	it('`close` then `unmount` together: closes, then unmounts and completes once [root-51]', () => {
		const { state, steps } = run(plain, [
			{ type: 'program-open', trigger: null },
			{ type: 'program-close' },
			{ type: 'hold', close: 1 },
			{ type: 'program-unmount' },
			{ type: 'exit-finished' },
		]);
		expect(steps[1]?.request).toEqual({ open: false, reason: 'imperative-action', trigger: null });
		expect(steps[2]?.state).toMatchObject({ kind: 'closing', exit: 'hold' });
		expect(steps[3]?.commands.map((command) => command.type)).toEqual([
			'stop-positioning',
			'unmount-view',
			'emit-change-complete',
			'owner-changed',
		]);
		expect(state).toMatchObject({ kind: 'closed', kept: false });
		expect(completions(steps)).toEqual([{ type: 'emit-change-complete', open: false }]);
	});

	it('a refused close leaves nothing behind, and the next close unmounts normally [conformance-14]', () => {
		const opened = run(plain, [press]).state;
		const refused = nextBrnPopoverState(opened, { type: 'program-close' }, plain);
		expect(refused.request).not.toBeNull();
		if (refused.request === null) return;
		const usedUp = { ...opened, closes: 1 };
		expect(refused.refused).toEqual({ kind: 'step', state: usedUp, commands: [] });
		const events: BrnPopoverEvent[] = [
			{ type: 'program-close' },
			{ type: 'hold', close: 1 },
			{ type: 'exit-finished' },
		];
		const { state, steps } = run(plain, events, usedUp);
		expect(steps[0]?.state).toMatchObject({ kind: 'closing', closes: 2, allowed: [2], exit: 'unmount' });
		expect(steps[1]?.state).toBe(steps[0]?.state);
		expect(state).toMatchObject({ kind: 'closed' });
		expect(steps[2]?.commands).toContainEqual({ type: 'unmount-view' });
	});
});

describe('change requests', () => {
	it('a refused open keeps it closed and the trigger inactive [conformance-10]', () => {
		const closed = initialBrnPopoverState(false, plain);
		const step = nextBrnPopoverState(closed, press, plain);
		expect(step.request).toEqual({ open: true, reason: 'trigger-press', trigger: T1 });
		if (step.request === null) return;
		expect(step.refused).toEqual({ kind: 'unchanged' });
		expect(brnPopoverTriggerStatus(closed, T1)).toBe('inactive');
		expect(brnPopoverActiveTrigger(closed)).toBeNull();
	});

	it('`close()` while open reports the reason imperative-action [conformance-13]', () => {
		const { state, steps } = run(plain, [press, { type: 'program-close' }]);
		expect(steps[1]?.request).toEqual({ open: false, reason: 'imperative-action', trigger: T1 });
		expect(state).toMatchObject({ kind: 'closing', reason: 'imperative-action' });
		const asked = run(controlled, [{ type: 'open-input', open: true }, { type: 'program-close' }]);
		expect(asked.steps[1]?.request).toEqual({ open: false, reason: 'imperative-action', trigger: null });
	});

	it('a click opens it and marks the trigger as the expanded one [conformance-20]', () => {
		const { state, steps } = run(plain, [press]);
		expect(steps[0]?.request).toEqual({ open: true, reason: 'trigger-press', trigger: T1 });
		expect(brnPopoverActiveTrigger(state)).toBe(T1);
		expect(brnPopoverTriggerStatus(state, T1)).toBe('pressed');
		expect(brnPopoverTriggerStatus(state, toBrnTriggerId('t2'))).toBe('inactive');
	});
});

describe('content-removed', () => {
	const kept: BrnPopoverContext = { ...plain, keepMounted: true };

	it('forgets a kept view, so the next open mounts the new content', () => {
		const closed = run(kept, [press, press, { type: 'exit-finished' }]).state;
		expect(closed).toMatchObject({ kind: 'closed', kept: true });
		const { state, steps } = run(kept, [{ type: 'content-removed' }, press], closed);
		expect(steps[0]).toMatchObject({ commands: [{ type: 'unmount-view' }], request: null });
		expect(steps[0]?.state).toMatchObject({ kind: 'closed', kept: false });
		expect(state).toMatchObject({ kind: 'open' });
		expect(steps[1]?.commands.slice(0, 2)).toEqual([{ type: 'remember-focus' }, { type: 'mount-view' }]);
	});

	it('finishes a close at once when the content goes during the exit animation', () => {
		const { state, steps } = run(kept, [press, press, { type: 'content-removed' }]);
		expect(state).toMatchObject({ kind: 'closed', kept: false });
		expect(steps[2]?.commands).toEqual([
			{ type: 'stop-positioning' },
			{ type: 'unmount-view' },
			{ type: 'emit-change-complete', open: false },
			{ type: 'owner-changed', change: { kind: 'closed' } },
		]);
	});
});

describe('reopening a kept-mounted popover', () => {
	it('shows the kept view, makes the page inert and moves focus in again, in that order [ngp-30]', () => {
		const trapping: BrnPopoverContext = { ...plain, keepMounted: true, modal: 'trap-focus' };
		const { state, steps } = run(trapping, [press, press, { type: 'exit-finished' }, press]);
		expect(steps[2]?.commands).toContainEqual({ type: 'hide-view' });
		expect(state).toMatchObject({ kind: 'open', modality: { focus: 'trapped' } });
		const types = steps[3]?.commands.map((command) => command.type) ?? [];
		expect(types).toEqual([
			'remember-focus',
			'show-view',
			'start-positioning',
			'withdraw-owed-focus',
			'enter-tree',
			'make-outside-inert',
			'focus',
			'owner-changed',
		]);
		expect(steps[3]?.commands.at(-2)).toEqual({
			type: 'focus',
			target: 'popup-initial',
			when: 'always',
			trigger: T1,
			source: { kind: 'trigger', gesture: { kind: 'press', input: 'mouse', action: 'activate' } },
		});
	});
});

describe('the parent opens it and a user closes it in the same tick', () => {
	it('gives one defined result: the close is asked for, and applied once the parent agrees [ng-3]', () => {
		const { state, steps } = run(controlled, [{ type: 'open-input', open: true }, { type: 'escape-key' }]);
		expect(steps[0]?.request).toBeNull();
		expect(steps[1]?.request).toEqual({ open: false, reason: 'escape-key', trigger: null });
		expect(state).toMatchObject({ kind: 'open', closeRequested: { reason: 'escape-key' } });
		const closed = nextBrnPopoverState(state, { type: 'open-input', open: false }, controlled);
		expect(closed.state).toMatchObject({ kind: 'closing', reason: 'escape-key' });
		expect(closed.request).toBeNull();
	});
});

describe('content-replaced', () => {
	it('remounts the view while open, and positions and focuses it again [ngp-44]', () => {
		const { state, steps } = run(plain, [press, { type: 'content-replaced' }]);
		expect(steps[1]?.state).toBe(steps[0]?.state);
		expect(state).toMatchObject({ kind: 'open', owner: { kind: 'trigger', trigger: T1 } });
		expect(steps[1]).toMatchObject({ request: null });
		expect(steps[1]?.commands).toEqual([
			{ type: 'remount-view' },
			{ type: 'start-positioning', anchor: T1 },
			{
				type: 'focus',
				target: 'popup-initial',
				when: 'always',
				trigger: T1,
				source: { kind: 'trigger', gesture: { kind: 'press', input: 'mouse', action: 'activate' } },
			},
		]);
	});

	it('does not move focus into a popup a hover opened', () => {
		const { steps } = run(plain, [hoverNow, { type: 'content-replaced' }]);
		expect(steps[1]?.commands.map((command) => command.type)).toEqual(['remount-view', 'start-positioning']);
	});

	it('discards a kept view while closed, and finishes a close at once', () => {
		const kept: BrnPopoverContext = { ...plain, keepMounted: true };
		const closed = run(kept, [press, press, { type: 'exit-finished' }, { type: 'content-replaced' }]);
		expect(closed.state).toMatchObject({ kind: 'closed', kept: false });
		expect(closed.steps[3]?.commands).toEqual([{ type: 'unmount-view' }]);
		const closing = run(kept, [press, press, { type: 'content-replaced' }]);
		expect(closing.state).toMatchObject({ kind: 'closed', kept: false });
		expect(run(plain, [{ type: 'content-replaced' }]).steps[0]).toMatchObject({ commands: [], request: null });
	});
});

describe('brnPopoverPressOpened', () => {
	const programOpen: BrnPopoverEvent = { type: 'program-open', trigger: null };

	it('is true only while a trigger press owns the open popup', () => {
		expect(brnPopoverPressOpened(run(plain, [press]).state)).toBe(true);
		expect(brnPopoverPressOpened(run(plain, [hoverNow]).state)).toBe(false);
		expect(brnPopoverPressOpened(run(plain, [programOpen]).state)).toBe(false);
		expect(brnPopoverPressOpened(run(plain, [press, press]).state)).toBe(false);
		expect(brnPopoverPressOpened(initialBrnPopoverState(false, plain))).toBe(false);
	});
});
