import { itemAt } from '@spartan-ng/brain/testing';
import {
	brnPopoverActiveTrigger,
	brnPopoverInstant,
	brnPopoverLabelledBy,
	brnPopoverMounted,
} from './brn-popover-derived';
import {
	type BrnPopoverContext,
	type BrnPopoverEvent,
	type BrnPopoverState,
	type BrnPopoverStep,
	type BrnPressInput,
	type BrnTriggerId,
	toBrnTriggerId,
} from './brn-popover-model';
import { initialBrnPopoverState, nextBrnPopoverState } from './brn-popover-transition';

const T1 = toBrnTriggerId('t1');
const T2 = toBrnTriggerId('t2');

function context(overrides: Partial<BrnPopoverContext> = {}): BrnPopoverContext {
	return {
		controlled: false,
		triggerId: null,
		modal: false,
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
		programPinReleasedBy: 'owner-leave',
		popupPress: 'pins',
		triggerRenamed: 'follow',
		hasChildren: false,
		nestedOpen: [],
		bubbles: { escapeKey: false, itemPress: false, popupTab: false },
		...overrides,
	};
}

function press(trigger: BrnTriggerId = T1, input: BrnPressInput = 'mouse'): BrnPopoverEvent {
	return { type: 'trigger-press', trigger, input, action: 'activate', release: 'consumed' };
}

function run(events: BrnPopoverEvent[], ctx = context(), start = initialBrnPopoverState(false, ctx)) {
	let state: BrnPopoverState = start;
	const steps: BrnPopoverStep[] = [];
	for (const event of events) {
		const step = nextBrnPopoverState(state, event, ctx);
		steps.push(step);
		state = step.state;
	}
	return { state, steps, commands: steps.flatMap((step) => step.commands.map((command) => command.type)) };
}

function lastStep(steps: BrnPopoverStep[]): BrnPopoverStep {
	const step = steps.at(-1);
	if (!step) throw new Error('no steps');
	return step;
}

const openedByT1 = (ctx = context()) => run([press(T1)], ctx).state;

describe('BrnPopover model', () => {
	describe('base-ui root', () => {
		it('a controlled close before the first render finishes waits for the exit, then completes once [root-1, root-2]', () => {
			const ctx = context({ controlled: true });
			const { state, steps } = run(
				[{ type: 'open-input', open: false }, { type: 'exit-finished' }],
				ctx,
				initialBrnPopoverState(true, ctx),
			);
			expect(state.kind).toBe('closed');
			expect(itemAt(steps, 0, 'steps').commands).not.toContainEqual({ type: 'emit-change-complete', open: false });
			expect(lastStep(steps).commands).toContainEqual({ type: 'emit-change-complete', open: false });
		});

		it('a controlled open applied then closed at once unmounts and completes [root-3]', () => {
			const ctx = context({ controlled: true });
			const { state, steps } = run(
				[press(), { type: 'open-input', open: true }, { type: 'open-input', open: false }, { type: 'exit-finished' }],
				ctx,
			);
			expect(itemAt(steps, 0, 'steps').request).toEqual({ open: true, reason: 'trigger-press', trigger: T1 });
			expect(itemAt(steps, 0, 'steps').state.kind).toBe('closed');
			expect(itemAt(steps, 1, 'steps').state).toMatchObject({ kind: 'open', owner: { kind: 'trigger', trigger: T1 } });
			expect(state.kind).toBe('closed');
			expect(lastStep(steps).commands).toContainEqual({ type: 'unmount-view' });
		});

		it('closes when the trigger is pressed twice [root-7]', () => {
			const { state, steps } = run([press(), press()]);
			expect(state).toMatchObject({ kind: 'closing', reason: 'trigger-press' });
			expect(lastStep(steps).request).toEqual({ open: false, reason: 'trigger-press', trigger: T1 });
		});

		it('enters the overlay tree on every open and leaves it on every close [root-8]', () => {
			const { commands } = run([
				press(),
				{ type: 'escape-key' },
				{ type: 'exit-finished' },
				press(),
				{ type: 'outside-press', pressed: { kind: 'none' }, target: 'page', moment: 'focus-settled' },
			]);
			expect(commands.filter((type) => type === 'enter-tree')).toHaveLength(2);
			expect(commands.filter((type) => type === 'leave-tree')).toHaveLength(2);
		});

		it('a controlled popover reports an open and a close request [root-9]', () => {
			const ctx = context({ controlled: true });
			const { steps } = run([press(), { type: 'open-input', open: true }, press()], ctx);
			expect(steps.map((step) => step.request?.open)).toEqual([true, undefined, false]);
		});

		it('a held close keeps the view until a later normal close unmounts it [root-10]', () => {
			const { state, steps } = run([
				press(),
				press(),
				{ type: 'hold', close: 1 },
				{ type: 'exit-finished' },
				{ type: 'program-open', trigger: null },
				press(),
				{ type: 'exit-finished' },
			]);
			expect(itemAt(steps, 3, 'steps').state).toMatchObject({ kind: 'closing', exit: 'hold' });
			expect(brnPopoverActiveTrigger(itemAt(steps, 3, 'steps').state)).toBeNull();
			expect(state.kind).toBe('closed');
			expect(lastStep(steps).commands).toContainEqual({ type: 'unmount-view' });
		});

		it('defaultOpen opens and stays uncontrolled, so a trigger press closes it [root-16, conformance-6]', () => {
			const ctx = context();
			expect(initialBrnPopoverState(true, ctx).kind).toBe('open');
			const { state } = run([press()], ctx, initialBrnPopoverState(true, ctx));
			expect(state).toMatchObject({ kind: 'closing', reason: 'trigger-press' });
		});

		it('cancelling a close press is the runner dropping the step; the state names the request first [root-21]', () => {
			const opened = openedByT1();
			const step = nextBrnPopoverState(opened, { type: 'close-press', reason: 'close-press' }, context());
			expect(step.request).toEqual({ open: false, reason: 'close-press', trigger: T1 });
			expect(opened).toMatchObject({ kind: 'open', owner: { trigger: T1 } });
		});

		it('with keepMounted, a close press returns focus to the trigger and hides the view [root-23]', () => {
			const ctx = context({ keepMounted: true });
			const { steps } = run([press(), { type: 'close-press', reason: 'close-press' }, { type: 'exit-finished' }], ctx);
			expect(itemAt(steps, 1, 'steps').commands).toContainEqual({
				type: 'focus',
				target: 'trigger',
				when: 'always',
				trigger: T1,
				source: { kind: 'trigger', gesture: { kind: 'press', input: 'mouse', action: 'activate' } },
				ring: 'browser',
			});
			expect(itemAt(steps, 2, 'steps').commands).toContainEqual({ type: 'hide-view' });
		});

		it('reopening a kept view shows it before moving focus into it [root-24]', () => {
			const ctx = context({ keepMounted: true });
			const { steps } = run(
				[press(), { type: 'focus-guard', guard: 'after-popup' }, { type: 'exit-finished' }, press()],
				ctx,
			);
			const types = lastStep(steps).commands.map((command) => command.type);
			expect(types.indexOf('show-view')).toBeGreaterThanOrEqual(0);
			expect(types.indexOf('show-view')).toBeLessThan(types.indexOf('focus'));
			expect(types).not.toContain('mount-view');
		});

		it('tabbing out after the popup closes it and focuses the element after the trigger [root-27, root-32, root-35]', () => {
			const step = nextBrnPopoverState(openedByT1(), { type: 'focus-guard', guard: 'after-popup' }, context());
			expect(step.state).toMatchObject({ kind: 'closing', reason: 'focus-out' });
			expect(step.commands).toContainEqual({
				type: 'focus',
				target: 'after-trigger',
				when: 'always',
				trigger: T1,
				source: { kind: 'trigger', gesture: { kind: 'press', input: 'mouse', action: 'activate' } },
			});
		});

		it('tabbing out after the popup keeps it open and focuses the element after the trigger when focus-out does not close it', () => {
			const kept = context({ closeOnFocusOut: false });
			const step = nextBrnPopoverState(openedByT1(kept), { type: 'focus-guard', guard: 'after-popup' }, kept);
			expect(step.state).toMatchObject({ kind: 'open' });
			expect(step.request).toBeNull();
			expect(step.commands).toEqual([
				{
					type: 'focus',
					target: 'after-trigger',
					when: 'always',
					trigger: T1,
					source: { kind: 'tab' },
				},
			]);
		});

		it('Shift+Tab from the popup focuses the trigger and keeps it open; Tab goes back in [root-30, root-33, root-36]', () => {
			const { steps, state } = run([
				press(),
				{ type: 'focus-guard', guard: 'before-popup' },
				{ type: 'focus-guard', guard: 'after-trigger' },
			]);
			expect(state.kind).toBe('open');
			expect(itemAt(steps, 1, 'steps').commands).toContainEqual({
				type: 'focus',
				target: 'trigger',
				when: 'always',
				trigger: T1,
				source: { kind: 'tab' },
				ring: 'browser',
			});
			expect(itemAt(steps, 2, 'steps').commands).toContainEqual({
				type: 'focus',
				target: 'popup-first',
				when: 'always',
				trigger: null,
				source: { kind: 'tab' },
			});
		});

		it('Shift+Tab from the trigger closes it and focuses the element before the trigger [root-31, root-34]', () => {
			const step = nextBrnPopoverState(openedByT1(), { type: 'focus-guard', guard: 'before-trigger' }, context());
			expect(step.state).toMatchObject({ kind: 'closing', reason: 'focus-out' });
			expect(step.commands).toContainEqual({
				type: 'focus',
				target: 'before-trigger',
				when: 'always',
				trigger: T1,
				source: { kind: 'trigger', gesture: { kind: 'press', input: 'mouse', action: 'activate' } },
			});
		});

		it('focus leaving a non-modal popup closes it without moving focus [root-41]', () => {
			const step = nextBrnPopoverState(openedByT1(), { type: 'focus-out' }, context());
			expect(step.state).toMatchObject({ kind: 'closing', reason: 'focus-out' });
			expect(step.commands.some((command) => command.type === 'focus')).toBe(false);
		});

		it('during the exit, a guard after the trigger does not reopen or focus the popup [root-43]', () => {
			const { steps } = run([press(), { type: 'escape-key' }, { type: 'focus-guard', guard: 'after-trigger' }]);
			expect(lastStep(steps).state.kind).toBe('closing');
			expect(lastStep(steps).commands).toEqual([]);
		});

		it('unmount after a held close removes the view and completes once [root-47, root-55]', () => {
			const { steps } = run([
				press(),
				{ type: 'program-close' },
				{ type: 'hold', close: 1 },
				{ type: 'program-unmount' },
				{ type: 'program-unmount' },
			]);
			expect(itemAt(steps, 3, 'steps').commands).toEqual([
				{ type: 'stop-positioning' },
				{ type: 'unmount-view' },
				{ type: 'emit-change-complete', open: false },
				{ type: 'owner-changed', change: { kind: 'closed' } },
			]);
			expect(itemAt(steps, 4, 'steps').commands).toEqual([]);
		});

		it('unmount after the automatic unmount does nothing [root-48]', () => {
			const { steps } = run([press(), press(), { type: 'exit-finished' }, { type: 'program-unmount' }]);
			expect(lastStep(steps).commands).toEqual([]);
		});

		it('unmount while open is ignored and leaves no flag behind [root-50, root-53]', () => {
			const { steps, state } = run([
				press(),
				{ type: 'enter-started' },
				{ type: 'program-unmount' },
				press(),
				{ type: 'exit-finished' },
			]);
			expect(itemAt(steps, 2, 'steps').state).toEqual(itemAt(steps, 1, 'steps').state);
			expect(state.kind).toBe('closed');
		});

		it('a controlled close with a hold, then unmount [root-52]', () => {
			const ctx = context({ controlled: true });
			const { steps, state } = run(
				[
					{ type: 'program-close' },
					{ type: 'open-input', open: false },
					{ type: 'hold', close: 1 },
					{ type: 'program-unmount' },
				],
				ctx,
				initialBrnPopoverState(true, ctx),
			);
			expect(itemAt(steps, 0, 'steps').request).toEqual({ open: false, reason: 'imperative-action', trigger: null });
			expect(itemAt(steps, 0, 'steps').state.kind).toBe('open');
			expect(state.kind).toBe('closed');
		});

		it('unmount and a reopen, then a normal close completes a second time [root-54]', () => {
			const { commands } = run([
				press(),
				press(),
				{ type: 'hold', close: 1 },
				{ type: 'program-unmount' },
				{ type: 'program-open', trigger: null },
				press(),
				{ type: 'exit-finished' },
			]);
			expect(commands.filter((type) => type === 'emit-change-complete')).toHaveLength(2);
		});

		it('close() closes with reason imperative-action [root-56]', () => {
			const step = nextBrnPopoverState(openedByT1(), { type: 'program-close' }, context());
			expect(step.state).toMatchObject({ kind: 'closing', reason: 'imperative-action' });
		});

		it('after a controlled close and unmount, a later open by the parent has no active trigger [root-57]', () => {
			const ctx = context({ controlled: true });
			const { state } = run(
				[
					press(),
					{ type: 'open-input', open: true },
					{ type: 'open-input', open: false },
					{ type: 'program-unmount' },
					{ type: 'open-input', open: true },
				],
				ctx,
			);
			expect(state).toMatchObject({ kind: 'open', owner: { kind: 'program', trigger: null } });
			expect(brnPopoverActiveTrigger(state)).toBeNull();
		});

		it('modal without a Close part: tabbing out closes [root-61]', () => {
			const step = nextBrnPopoverState(
				openedByT1(context({ modal: true })),
				{ type: 'focus-guard', guard: 'after-popup' },
				context({ modal: true }),
			);
			expect(step.state.kind).toBe('closing');
		});

		it('modal with a Close part traps focus, so the guard does not close [root-60]', () => {
			const ctx = context({ modal: true, closePart: true });
			const step = nextBrnPopoverState(openedByT1(ctx), { type: 'focus-guard', guard: 'after-popup' }, ctx);
			expect(step.state.kind).toBe('open');
		});

		it('a popover opened by code returns focus to what was focused before it opened [root-69]', () => {
			const { steps } = run([
				{ type: 'program-open', trigger: null },
				{ type: 'close-press', reason: 'close-press' },
			]);
			expect(lastStep(steps).commands).toContainEqual({
				type: 'focus',
				target: 'before-open',
				when: 'always',
				trigger: null,
				source: null,
				ring: 'browser',
			});
		});

		it('a hold belongs to its close: a later close without one unmounts [root-77]', () => {
			const { state, steps } = run([
				press(),
				{ type: 'program-close' },
				{ type: 'hold', close: 1 },
				{ type: 'program-open', trigger: null },
				{ type: 'program-close' },
				{ type: 'exit-finished' },
			]);
			expect(state.kind).toBe('closed');
			expect(lastStep(steps).commands).toContainEqual({ type: 'unmount-view' });
		});

		it('destroying a held popover removes the view; the next instance starts open with defaultOpen [root-78]', () => {
			const { state, steps } = run([press(), press(), { type: 'hold', close: 1 }, { type: 'destroyed' }]);
			expect(state.kind).toBe('destroyed');
			expect(lastStep(steps).commands).toContainEqual({ type: 'unmount-view' });
			expect(initialBrnPopoverState(true, context()).kind).toBe('open');
		});

		it('an outside press reports the active trigger [root-79]', () => {
			const opened = run([press(T2)]).state;
			const step = nextBrnPopoverState(
				opened,
				{ type: 'outside-press', pressed: { kind: 'none' }, target: 'page', moment: 'focus-settled' },
				context(),
			);
			expect(step.request).toEqual({ open: false, reason: 'outside-press', trigger: T2 });
		});

		it('an Escape close is a dismissal; the next open has no instant [root-81]', () => {
			const { steps, state } = run([press(), { type: 'escape-key' }, { type: 'exit-finished' }, press()]);
			expect(brnPopoverInstant(itemAt(steps, 1, 'steps').state, 'press-popup')).toBe('dismiss');
			expect(brnPopoverInstant(itemAt(steps, 2, 'steps').state, 'press-popup')).toBe('dismiss');
			expect(brnPopoverInstant(state, 'press-popup')).toBeNull();
		});

		it('after a controlled open without a trigger, pressing a trigger asks to close [root-83]', () => {
			const ctx = context({ controlled: true });
			const { steps } = run([{ type: 'open-input', open: true }, press()], ctx);
			expect(lastStep(steps).request).toEqual({ open: false, reason: 'trigger-press', trigger: null });
		});

		it('an open by code after a trigger closed it returns focus to that trigger when nothing else had focus [root-84]', () => {
			const { steps } = run([
				press(),
				press(),
				{ type: 'exit-finished' },
				{ type: 'program-open', trigger: null },
				{ type: 'escape-key' },
			]);
			expect(lastStep(steps).commands).toContainEqual({
				type: 'focus',
				target: 'before-open',
				when: 'always',
				trigger: T1,
				source: null,
				ring: 'shown',
			});
		});
	});

	describe('base-ui detached triggers', () => {
		it('pressing another trigger moves the popup and reports the new trigger [detached-9]', () => {
			const { steps, state } = run([press(T1), press(T2)]);
			expect(state).toMatchObject({ kind: 'open', owner: { trigger: T2 }, switchedFrom: T1 });
			expect(lastStep(steps).request).toEqual({ open: true, reason: 'trigger-press', trigger: T2 });
			expect(brnPopoverActiveTrigger(state)).toBe(T2);
			expect(nextBrnPopoverState(state, press(T2), context()).state.kind).toBe('closing');
		});

		it('opened by the parent with a triggerId from body focus, focus returns to that trigger [detached-14]', () => {
			const ctx = context({ controlled: true, triggerId: T2 });
			const { steps } = run(
				[
					{ type: 'open-input', open: true },
					{ type: 'close-press', reason: 'close-press' },
					{ type: 'open-input', open: false },
				],
				ctx,
			);
			expect(lastStep(steps).commands).toContainEqual({
				type: 'focus',
				target: 'before-open',
				when: 'always',
				trigger: T2,
				source: null,
				ring: 'browser',
			});
		});

		it('removing the owning trigger keeps it open; the close then reports no trigger [detached-15]', () => {
			const { steps, state } = run([press(T1), { type: 'trigger-removed', trigger: T1 }, { type: 'escape-key' }]);
			expect(itemAt(steps, 1, 'steps').state.kind).toBe('open');
			expect(lastStep(steps).request).toEqual({ open: false, reason: 'escape-key', trigger: null });
			expect(state.kind).toBe('closing');
		});

		it('after the owning trigger is removed, one press on another trigger moves the popup there', () => {
			const { steps, state } = run([press(T1), { type: 'trigger-removed', trigger: T1 }, press(T2)]);
			expect(lastStep(steps).request).toEqual({ open: true, reason: 'trigger-press', trigger: T2 });
			expect(state).toMatchObject({ kind: 'open', owner: { kind: 'trigger', trigger: T2 } });
		});

		it('after the owning trigger is removed, a press on a new element with its id closes the popup', () => {
			const { steps } = run([press(T1), { type: 'trigger-removed', trigger: T1 }, press(T1)]);
			expect(lastStep(steps).request).toEqual({ open: false, reason: 'trigger-press', trigger: null });
		});

		it('the trigger-change instant shows only while open after a switch [detached-16, detached-17, detached-18, detached-19, detached-20]', () => {
			const { steps } = run([
				press(T1),
				press(T2),
				{ type: 'close-press', reason: 'close-press' },
				{ type: 'exit-finished' },
				press(T2),
			]);
			expect(brnPopoverInstant(itemAt(steps, 1, 'steps').state, 'press-popup')).toBe('trigger-change');
			expect(steps.slice(2).map((step) => brnPopoverInstant(step.state, 'press-popup'))).not.toContain(
				'trigger-change',
			);
		});

		it('a controlled close keeps the trigger-change instant while it waits for the parent, not once closing [detached-21]', () => {
			const ctx = context({ controlled: true, triggerId: T1 });
			const { steps } = run(
				[
					{ type: 'open-input', open: true },
					{ type: 'trigger-id-input', target: { kind: 'mounted', trigger: T2 } },
					{ type: 'escape-key' },
					{ type: 'open-input', open: false },
				],
				ctx,
			);
			expect(itemAt(steps, 2, 'steps').request).toMatchObject({ open: false, reason: 'escape-key' });
			expect(brnPopoverInstant(itemAt(steps, 2, 'steps').state, 'press-popup')).toBe('trigger-change');
			expect(itemAt(steps, 3, 'steps').state.kind).toBe('closing');
			expect(brnPopoverInstant(itemAt(steps, 3, 'steps').state, 'press-popup')).not.toBe('trigger-change');
		});

		it('the parent moves the open popup with triggerId, and closing keeps that trigger [detached-conformance-8, detached-conformance-9]', () => {
			const ctx = context({ controlled: true, triggerId: T1 });
			const { steps } = run(
				[
					{ type: 'open-input', open: true },
					{ type: 'trigger-id-input', target: { kind: 'mounted', trigger: T2 } },
					{ type: 'escape-key' },
					{ type: 'open-input', open: false },
				],
				ctx,
			);
			expect(itemAt(steps, 1, 'steps').state).toMatchObject({ kind: 'open', switchedFrom: T1 });
			expect(itemAt(steps, 1, 'steps').commands).toEqual([
				{ type: 'start-positioning', anchor: T2 },
				{ type: 'owner-changed', change: { kind: 'moved', from: T1, to: T2 } },
			]);
			expect(itemAt(steps, 2, 'steps').request).toEqual({ open: false, reason: 'escape-key', trigger: T2 });
			expect(lastStep(steps).state).toMatchObject({ kind: 'closing', owner: { trigger: T2 } });
		});
	});

	describe('base-ui trigger, close, backdrop, transitions', () => {
		it('a disabled trigger does not open [trigger-3]', () => {
			const { state, steps } = run([press()], context({ disabledTriggers: new Set([T1]) }));
			expect(state.kind).toBe('closed');
			expect(itemAt(steps, 0, 'steps').request).toBeNull();
		});

		it('keyboard activation opens like a press, with the click instant [trigger-20]', () => {
			const { state } = run([press(T1, 'keyboard')]);
			expect(state.kind).toBe('open');
			expect(brnPopoverInstant(state, 'press-popup')).toBe('click');
		});

		it('the Close part closes [close-3]', () => {
			const step = nextBrnPopoverState(openedByT1(), { type: 'close-press', reason: 'close-press' }, context());
			expect(step.state).toMatchObject({ kind: 'closing', reason: 'close-press' });
		});

		it('reports the trigger it is anchored to when the controlled id names no mounted trigger [close-5]', () => {
			const ctx = context({ controlled: true, triggerId: T1 });
			const opened = nextBrnPopoverState(initialBrnPopoverState(false, ctx), { type: 'open-input', open: true }, ctx);
			const repointed = nextBrnPopoverState(
				opened.state,
				{ type: 'trigger-id-input', target: { kind: 'unmounted', trigger: toBrnTriggerId('unregistered') } },
				ctx,
			);
			expect(repointed.commands).toEqual([]);
			const step = nextBrnPopoverState(repointed.state, { type: 'close-press', reason: 'close-press' }, ctx);
			expect(step.request).toEqual({ open: false, reason: 'close-press', trigger: T1 });
		});

		it('with no trigger the close reports none [close-6]', () => {
			const ctx = context();
			const step = nextBrnPopoverState(
				initialBrnPopoverState(true, ctx),
				{ type: 'close-press', reason: 'close-press' },
				ctx,
			);
			expect(step.request).toEqual({ open: false, reason: 'close-press', trigger: null });
		});

		it('open from the start has no entry phase [backdrop-2-3]', () => {
			const state = initialBrnPopoverState(true, context());
			expect(state).toMatchObject({ kind: 'open', entering: { kind: 'none' } });
		});

		it('a kept view opens with one entry phase and is reused [transition-1]', () => {
			const ctx = context({ keepMounted: true });
			const { steps } = run(
				[press(), { type: 'enter-started' }, { type: 'escape-key' }, { type: 'exit-finished' }, press()],
				ctx,
			);
			expect(itemAt(steps, 0, 'steps').state).toMatchObject({ entering: { kind: 'own' } });
			expect(itemAt(steps, 1, 'steps').state).toMatchObject({ entering: { kind: 'none' } });
			expect(brnPopoverMounted(itemAt(steps, 3, 'steps').state)).toBe(true);
			expect(lastStep(steps).commands.map((command) => command.type)).toContain('show-view');
		});

		it('reopening during the exit animation shows it open again without an entry phase', () => {
			const { state, commands } = run([press(), { type: 'escape-key' }, press()]);
			expect(state).toMatchObject({ kind: 'open', entering: { kind: 'none' } });
			expect(commands.filter((type) => type === 'mount-view')).toHaveLength(1);
		});

		it('reopening from another trigger during the exit moves the popup to it', () => {
			const { steps } = run([press(T1), { type: 'escape-key' }, press(T2)]);
			expect(lastStep(steps).commands).toContainEqual({ type: 'start-positioning', anchor: T2 });
			const same = run([press(T1), { type: 'escape-key' }, press(T1)]);
			expect(lastStep(same.steps).commands.map((command) => command.type)).not.toContain('start-positioning');
		});
	});

	describe('base-ui popup conformance', () => {
		it('the open input opens it [conformance-4]', () => {
			const ctx = context({ controlled: true });
			expect(run([{ type: 'open-input', open: true }], ctx).state.kind).toBe('open');
		});

		it('with open held true, every close request is reported and it stays open [conformance-5]', () => {
			const ctx = context({ controlled: true });
			const { steps, state } = run(
				[{ type: 'escape-key' }, { type: 'escape-key' }],
				ctx,
				initialBrnPopoverState(true, ctx),
			);
			expect(steps.map((step) => step.request?.reason)).toEqual(['escape-key', 'escape-key']);
			expect(state.kind).toBe('open');
		});

		it('changes carry the reason and the trigger [conformance-9]', () => {
			const { steps } = run([press(), { type: 'escape-key' }]);
			expect(steps.map((step) => step.request)).toEqual([
				{ open: true, reason: 'trigger-press', trigger: T1 },
				{ open: false, reason: 'escape-key', trigger: T1 },
			]);
		});

		it('close() while closed reports nothing [conformance-11, conformance-12]', () => {
			expect(run([{ type: 'program-close' }]).steps[0]).toMatchObject({ request: null, commands: [] });
		});

		it('a hold that arrives after the close started still keeps the view [conformance-15-17]', () => {
			const { state, commands } = run([
				press(),
				{ type: 'escape-key' },
				{ type: 'hold', close: 1 },
				{ type: 'exit-finished' },
			]);
			expect(state).toMatchObject({ kind: 'closing', exit: 'hold' });
			expect(commands).not.toContain('emit-change-complete');
		});

		it('completion on open once entered, and on close once exited [conformance-24, conformance-25, conformance-26]', () => {
			const { steps } = run([press(), { type: 'enter-finished' }, press(), { type: 'exit-finished' }]);
			expect(itemAt(steps, 1, 'steps').commands).toEqual([{ type: 'emit-change-complete', open: true }]);
			expect(itemAt(steps, 3, 'steps').commands).toContainEqual({ type: 'emit-change-complete', open: false });
		});
	});

	describe('ng-primitives', () => {
		it('without a Title the popover is labelled by its trigger [ngp-1]', () => {
			const opened = openedByT1();
			expect(brnPopoverLabelledBy(opened, null)).toBe(T1);
			expect(brnPopoverLabelledBy(opened, 'title-1')).toBe('title-1');
		});

		it('an outside press on a focusable control leaves focus there [ngp-13]', () => {
			const control = document.createElement('button');
			const pressed = { kind: 'control', element: control } as const;
			const step = nextBrnPopoverState(
				openedByT1(),
				{ type: 'outside-press', pressed, target: 'page', moment: 'focus-settled' },
				context(),
			);
			expect(step.commands.filter((command) => command.type === 'focus' || command.type === 'focus-final')).toEqual([
				{ type: 'focus', target: 'pressed-control', control },
			]);
		});

		it('opening by code while open does nothing [ngp-22]', () => {
			expect(nextBrnPopoverState(openedByT1(), { type: 'program-open', trigger: null }, context())).toMatchObject({
				request: null,
				commands: [],
			});
		});

		it('ignores defaultOpen when the open input is false [conformance-7]', () => {
			const ctx = context({ controlled: true });
			const { state, steps } = run([{ type: 'created-open' }, { type: 'parts-settled', trigger: T1 }], ctx);
			expect(state).toMatchObject({ kind: 'closed', openRequested: null });
			expect(steps.every((step) => step.request === null && step.commands.length === 0)).toBe(true);
		});

		it('ignores defaultOpen when the open input is true, so Escape only asks to close [conformance-8]', () => {
			const ctx = context({ controlled: true });
			const { state, steps } = run([{ type: 'open-input', open: true }, { type: 'escape-key' }], ctx);
			expect(steps[1]?.request).toMatchObject({ open: false, reason: 'escape-key' });
			expect(state.kind).toBe('open');
		});

		it('several opens by code while a hover open is pending report one change [ngp-23]', () => {
			const { state, steps } = run([
				{ type: 'hover-enter', trigger: T1, delay: 300, via: 'hover', warm: false },
				{ type: 'program-open', trigger: null },
				{ type: 'program-open', trigger: null },
				{ type: 'timer-elapsed', timer: 'hover-open', trigger: T1 },
			]);
			expect(steps.flatMap((step) => (step.request === null ? [] : [step.request]))).toEqual([
				{ open: true, reason: 'imperative-action', trigger: null },
			]);
			expect(steps[1]?.commands).toContainEqual({ type: 'cancel-timer', timer: 'hover-open' });
			expect(state.kind).toBe('open');
		});

		it('kept content still closing is reused on reopen, not inserted twice [ngp-31]', () => {
			const ctx = context({ keepMounted: true });
			const { steps } = run([press(T1), { type: 'escape-key' }, press(T1)], ctx);
			expect(itemAt(steps, 1, 'steps').state.kind).toBe('closing');
			expect(itemAt(steps, 2, 'steps').state.kind).toBe('open');
			const views = itemAt(steps, 2, 'steps').commands.filter(
				(command) => command.type === 'mount-view' || command.type === 'show-view',
			);
			expect(views.length).toBeLessThanOrEqual(1);
			expect(itemAt(steps, 2, 'steps').commands.some((command) => command.type === 'mount-view')).toBe(false);
		});

		it('destroyed while open tears down silently and ignores later events [ngp-24, ngp-25, ngp-35]', () => {
			const { steps } = run([
				press(),
				{ type: 'destroyed' },
				{ type: 'program-open', trigger: null },
				{ type: 'exit-finished' },
			]);
			expect(itemAt(steps, 1, 'steps').request).toBeNull();
			expect(itemAt(steps, 1, 'steps').commands.map((command) => command.type)).toEqual([
				'leave-tree',
				'cancel-focus-frame',
				'stop-positioning',
				'unmount-view',
				'owner-changed',
			]);
			expect(steps.slice(2)).toEqual([
				{ state: { kind: 'destroyed' }, commands: [], request: null },
				{ state: { kind: 'destroyed' }, commands: [], request: null },
			]);
		});

		it('clearing the content closes with reason none [ngp-42]', () => {
			const step = nextBrnPopoverState(openedByT1(), { type: 'content-removed' }, context());
			expect(step.state).toMatchObject({ kind: 'closing', reason: 'none' });
		});

		it('scroll closes only when scroll behavior is close [ngp-60]', () => {
			expect(nextBrnPopoverState(openedByT1(), { type: 'scroll' }, context()).state.kind).toBe('open');
			const ctx = context({ scrollBehavior: 'close' });
			expect(nextBrnPopoverState(openedByT1(ctx), { type: 'scroll' }, ctx).state).toMatchObject({
				kind: 'closing',
				reason: 'scroll',
			});
		});

		it('a window resize closes an open popover for the reason window-resize and returns focus', () => {
			const step = nextBrnPopoverState(openedByT1(), { type: 'window-resize' }, context());
			expect(step.state).toMatchObject({ kind: 'closing', reason: 'window-resize' });
			expect(step.request).toEqual({ open: false, reason: 'window-resize', trigger: T1 });
			expect(step.commands).toContainEqual(
				expect.objectContaining({ type: 'focus', target: 'trigger', ring: 'browser' }),
			);
		});

		it('a focus on the trigger closes a painted popover whose behavior says a trigger focus closes, for the reason none', () => {
			const closing = context({ triggerFocus: 'closes' });
			const painted = nextBrnPopoverState(openedByT1(closing), { type: 'enter-started' }, closing).state;
			const step = nextBrnPopoverState(painted, { type: 'trigger-focus' }, closing);
			expect(step.state).toMatchObject({ kind: 'closing', reason: 'none' });
			expect(step.request).toEqual({ open: false, reason: 'none', trigger: T1 });
		});

		it('the focus the opening press gives the trigger does not close the popover that is still entering', () => {
			const closing = context({ triggerFocus: 'closes' });
			const entering = openedByT1(closing);
			const step = nextBrnPopoverState(entering, { type: 'trigger-focus' }, closing);
			expect(step).toEqual({ state: entering, commands: [], request: null });
		});

		it('a focus on the trigger keeps a painted popover open when its behavior ignores a trigger focus', () => {
			const painted = nextBrnPopoverState(openedByT1(), { type: 'enter-started' }, context()).state;
			const step = nextBrnPopoverState(painted, { type: 'trigger-focus' }, context());
			expect(step).toEqual({ state: painted, commands: [], request: null });
		});

		it('who places the popup does not decide a trigger focus: the setting of the behavior alone does', () => {
			const owning = context({ behaviorOwnsPlacement: 'always' });
			const placed = nextBrnPopoverState(openedByT1(owning), { type: 'enter-started' }, owning).state;
			expect(nextBrnPopoverState(placed, { type: 'trigger-focus' }, owning)).toEqual({
				state: placed,
				commands: [],
				request: null,
			});
			const closing = context({ behaviorOwnsPlacement: 'always', triggerFocus: 'closes' });
			const released = nextBrnPopoverState(placed, { type: 'behavior-placement-changed', owned: false }, closing).state;
			const step = nextBrnPopoverState(released, { type: 'trigger-focus' }, closing);
			expect(step.state).toMatchObject({ kind: 'closing', reason: 'none', placedBy: 'engine' });
		});

		it.each(['window-resize', 'trigger-focus'] as const)('%s changes nothing unless the popover is open', (type) => {
			const closed = initialBrnPopoverState(false, context());
			expect(nextBrnPopoverState(closed, { type }, context())).toEqual({
				state: closed,
				commands: [],
				request: null,
			});
			const closing = nextBrnPopoverState(openedByT1(), { type: 'escape-key' }, context()).state;
			expect(nextBrnPopoverState(closing, { type }, context())).toEqual({
				state: closing,
				commands: [],
				request: null,
			});
		});
	});

	describe('modal scroll lock', () => {
		it('locks scroll on open and unlocks on close only when modal is true', () => {
			const modal = run([press(), press()], context({ modal: true })).commands;
			expect(modal).toContain('lock-scroll');
			expect(modal).toContain('unlock-scroll');
			expect(run([press(), press()], context({ modal: 'trap-focus' })).commands).not.toContain('lock-scroll');
		});
	});

	describe('block scroll behavior', () => {
		const block = context({ scrollBehavior: 'block' });

		it('locks scroll on open and unlocks on close without a backdrop or an inert page', () => {
			const { steps, commands } = run([press(T1, 'touch'), press(T1, 'touch')], block);
			expect(itemAt(steps, 0, 'steps').commands).toContainEqual({ type: 'lock-scroll', when: 'immediate' });
			expect(commands.filter((type) => type === 'lock-scroll')).toHaveLength(1);
			expect(commands.filter((type) => type === 'unlock-scroll')).toHaveLength(1);
			expect(commands).not.toContain('show-backdrop');
			expect(commands).not.toContain('make-outside-inert');
		});

		it('stays open when the page scrolls', () => {
			expect(nextBrnPopoverState(openedByT1(block), { type: 'scroll' }, block).state.kind).toBe('open');
		});

		it('records the lock in the modality, apart from the modal page block', () => {
			expect(openedByT1(block)).toMatchObject({ modality: { blocksPage: false, scrollLock: 'immediate' } });
			expect(openedByT1(context({ modal: true }))).toMatchObject({
				modality: { blocksPage: true, scrollLock: 'cover-on-touch' },
			});
			expect(openedByT1(context({ modal: true, scrollBehavior: 'block' }))).toMatchObject({
				modality: { blocksPage: true, scrollLock: 'immediate' },
			});
			expect(openedByT1()).toMatchObject({ modality: { blocksPage: false, scrollLock: 'none' } });
		});

		it('locks scroll once and keeps the backdrop when the popover is also modal', () => {
			const ctx = context({ modal: true, closePart: true, scrollBehavior: 'block' });
			const { steps, commands } = run([press(T1, 'touch'), press(T1, 'touch')], ctx);
			expect(itemAt(steps, 0, 'steps').commands).toContainEqual({ type: 'lock-scroll', when: 'immediate' });
			expect(commands.filter((type) => type === 'lock-scroll')).toHaveLength(1);
			expect(commands.filter((type) => type === 'unlock-scroll')).toHaveLength(1);
			expect(commands).toContain('show-backdrop');
			expect(commands).toContain('hide-backdrop');
		});

		it('keeps the touch lock of a modal popover waiting for the popup to cover the page', () => {
			const ctx = context({ modal: true, closePart: true });
			expect(
				itemAt(run([press(T1, 'touch')], ctx).steps, 0, 'run([press(T1, "touch")], ctx).steps').commands,
			).toContainEqual({
				type: 'lock-scroll',
				when: 'when-covering',
			});
		});

		it('decides the lock timing in the model: only a modal touch open waits for the cover', () => {
			const modal = context({ modal: true, closePart: true });
			const lock = (ctx: BrnPopoverContext, input: BrnPressInput) =>
				itemAt(run([press(T1, input)], ctx).steps, 0, 'run([press(T1, input)], ctx).steps').commands.find(
					(command) => command.type === 'lock-scroll',
				);
			expect(lock(modal, 'touch')).toEqual({ type: 'lock-scroll', when: 'when-covering' });
			expect(lock(modal, 'mouse')).toEqual({ type: 'lock-scroll', when: 'immediate' });
			expect(lock(modal, 'keyboard')).toEqual({ type: 'lock-scroll', when: 'immediate' });
			expect(lock(block, 'touch')).toEqual({ type: 'lock-scroll', when: 'immediate' });
			expect(lock(block, 'mouse')).toEqual({ type: 'lock-scroll', when: 'immediate' });
		});

		it('locks a modal popover at once for every input when its modal lock is immediate', () => {
			const always = context({ modal: true, closePart: true, modalScrollLock: 'immediate' });
			const locks = (ctx: BrnPopoverContext, input: BrnPressInput) =>
				itemAt(run([press(T1, input)], ctx).steps, 0, 'run([press(T1, input)], ctx).steps').commands.filter(
					(command) => command.type === 'lock-scroll',
				);
			for (const input of ['touch', 'mouse', 'keyboard'] as const) {
				expect(locks(always, input)).toEqual([{ type: 'lock-scroll', when: 'immediate' }]);
				for (const modal of [false, 'trap-focus'] as const) {
					expect(locks({ ...always, modal }, input)).toEqual([]);
				}
			}
		});

		it('does not lock scroll while the popover only follows the hover', () => {
			const { commands } = run([{ type: 'hover-enter', trigger: T1, delay: 0, via: 'hover', warm: false }], block);
			expect(commands).not.toContain('lock-scroll');
		});
	});

	describe('trigger ids', () => {
		it('throws on an empty id or one with whitespace [ng-17]', () => {
			expect(() => toBrnTriggerId('')).toThrow('must be non-empty');
			expect(() => toBrnTriggerId('user menu')).toThrow('contain no whitespace');
		});
	});
});

describe('BrnPopover model, facts the glue reports', () => {
	const opened = (ctx = context()) => run([press(T1)], ctx).state;

	it('mounts the view when the portal registers after an open, and nothing while closed [detached-1]', () => {
		expect(nextBrnPopoverState(opened(), { type: 'portal-registered' }, context()).commands).toEqual([
			{ type: 'mount-view' },
		]);
		const closed = initialBrnPopoverState(false, context());
		expect(nextBrnPopoverState(closed, { type: 'portal-registered' }, context())).toEqual({
			state: closed,
			commands: [],
			request: null,
		});
	});

	it('remembers the focus to return to once, when it opens, not when the portal registers', () => {
		const opening = run([press(T1)]).steps[0];
		expect(opening?.commands.slice(0, 2)).toEqual([{ type: 'remember-focus' }, { type: 'mount-view' }]);
		const registered = nextBrnPopoverState(opened(), { type: 'portal-registered' }, context());
		expect(registered.commands).not.toContainEqual({ type: 'remember-focus' });
	});

	it('a press on an outside control closes and focuses that control; elsewhere it returns focus [ngp-20, ngp-21]', () => {
		const control = document.createElement('button');
		const pressed = { kind: 'control', element: control } as const;
		const onControl = nextBrnPopoverState(
			opened(),
			{ type: 'outside-press', pressed, target: 'page', moment: 'focus-settled' },
			context(),
		);
		expect(onControl.state.kind).toBe('closing');
		expect(onControl.commands).toContainEqual({ type: 'focus', target: 'pressed-control', control });
		const elsewhere = nextBrnPopoverState(
			opened(),
			{ type: 'outside-press', pressed: { kind: 'none' }, target: 'page', moment: 'focus-settled' },
			context(),
		);
		expect(elsewhere.commands).toContainEqual(
			expect.objectContaining({ type: 'focus', target: 'trigger', ring: 'browser' }),
		);
	});

	it('a controlled close focuses the control of the press that asked for it, whenever the parent applies it [ngp-13]', () => {
		const ctx = context({ controlled: true });
		const first = Object.assign(document.createElement('button'), { textContent: 'first' });
		const second = Object.assign(document.createElement('button'), { textContent: 'second' });
		const open = nextBrnPopoverState(initialBrnPopoverState(false, ctx), { type: 'open-input', open: true }, ctx).state;
		const asked = nextBrnPopoverState(
			open,
			{ type: 'outside-press', pressed: { kind: 'control', element: first }, target: 'page', moment: 'focus-settled' },
			ctx,
		);
		expect(asked.state).toMatchObject({
			kind: 'open',
			closeRequested: { reason: 'outside-press', focus: { target: 'pressed-control', control: first } },
		});
		const applied = nextBrnPopoverState(asked.state, { type: 'open-input', open: false }, ctx);
		expect(applied.state.kind).toBe('closing');
		expect(applied.commands).toContainEqual({ type: 'focus', target: 'pressed-control', control: first });
		const again = nextBrnPopoverState(
			asked.state,
			{ type: 'outside-press', pressed: { kind: 'control', element: second }, target: 'page', moment: 'focus-settled' },
			ctx,
		);
		const latest = nextBrnPopoverState(again.state, { type: 'open-input', open: false }, ctx);
		expect(latest.commands).toContainEqual({ type: 'focus', target: 'pressed-control', control: second });
		const reopened = nextBrnPopoverState(latest.state, { type: 'open-input', open: true }, ctx);
		expect(reopened.state).toMatchObject({ kind: 'open', closeRequested: null });
	});

	it('the triggerId input moves to a mounted trigger, to none, and waits for an unmounted one [close-5]', () => {
		const ctx = context({ controlled: true, triggerId: T1 });
		const open = nextBrnPopoverState(initialBrnPopoverState(false, ctx), { type: 'open-input', open: true }, ctx).state;
		const toNone = nextBrnPopoverState(open, { type: 'trigger-id-input', target: { kind: 'none' } }, ctx);
		expect(toNone.state).toMatchObject({ kind: 'open', owner: { trigger: null }, pendingTrigger: null });
		const waiting = nextBrnPopoverState(
			open,
			{ type: 'trigger-id-input', target: { kind: 'unmounted', trigger: T2 } },
			ctx,
		);
		expect(waiting.state).toMatchObject({ kind: 'open', owner: { trigger: T1 }, pendingTrigger: T2 });
		expect(waiting.commands).toEqual([]);
		const other = nextBrnPopoverState(waiting.state, { type: 'trigger-mounted', trigger: toBrnTriggerId('t3') }, ctx);
		expect(other.state).toBe(waiting.state);
		const mounted = nextBrnPopoverState(waiting.state, { type: 'trigger-mounted', trigger: T2 }, ctx);
		expect(mounted.state).toMatchObject({
			kind: 'open',
			owner: { trigger: T2 },
			pendingTrigger: null,
			switchedFrom: T1,
		});
		expect(mounted.commands).toEqual([
			{ type: 'start-positioning', anchor: T2 },
			{ type: 'owner-changed', change: { kind: 'moved', from: T1, to: T2 } },
		]);
	});

	it('a closing popover keeps its owner when the triggerId input names an unmounted trigger', () => {
		const ctx = context({ controlled: true, triggerId: T1 });
		const { state } = run(
			[
				{ type: 'open-input', open: true },
				{ type: 'open-input', open: false },
				{ type: 'trigger-id-input', target: { kind: 'unmounted', trigger: T2 } },
			],
			ctx,
		);
		expect(state).toMatchObject({ kind: 'closing', owner: { trigger: T1 } });
	});
});
