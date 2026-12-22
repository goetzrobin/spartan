import { brnDefaultContext } from './brn-popover-context';
import { brnPopoverActiveTrigger } from './brn-popover-derived';
import type { BrnPopoverContext, BrnPopoverEvent, BrnPopoverState, BrnPopoverStep } from './brn-popover-model';
import { toBrnTriggerId } from './brn-popover-model';
import { initialBrnPopoverState, nextBrnPopoverState } from './brn-popover-transition';

const A = toBrnTriggerId('edit-a');
const B = toBrnTriggerId('edit-b');
const C = toBrnTriggerId('edit-c');
const press = (trigger = A): BrnPopoverEvent => ({
	type: 'trigger-press',
	trigger,
	input: 'mouse',
	action: 'activate',
	release: 'consumed',
});
const rename = (from = A, to = B): BrnPopoverEvent => ({ type: 'trigger-renamed', from, to });
const recycle = (kept: boolean, trigger = A): BrnPopoverEvent => ({ type: 'trigger-recycled', trigger, kept });

function run(events: BrnPopoverEvent[], context: BrnPopoverContext = brnDefaultContext(false)) {
	let state: BrnPopoverState = initialBrnPopoverState(false, context);
	const steps: BrnPopoverStep[] = [];
	for (const event of events) {
		const step = nextBrnPopoverState(state, event, context);
		steps.push(step);
		state = step.state;
	}
	return { state, steps };
}

describe('BrnPopover model, a trigger whose id changes', () => {
	it('follow: the open popup stays open and the new id becomes the active trigger', () => {
		const { state, steps } = run([press(), rename(), { type: 'escape-key' }]);
		expect(steps[1]?.state.kind).toBe('open');
		expect(brnPopoverActiveTrigger(steps[1]?.state ?? state)).toBe(B);
		expect(steps[1]?.commands).toEqual([{ type: 'owner-changed', change: { kind: 'renamed', from: A, to: B } }]);
		expect(steps[2]?.request).toEqual({ open: false, reason: 'escape-key', trigger: B });
	});

	it('close: renaming the active trigger closes the popup and reports the new id', () => {
		const context = { ...brnDefaultContext(false), triggerRenamed: 'close' as const };
		const { steps } = run([press(), rename()], context);
		expect(steps[1]?.state.kind).toBe('closing');
		expect(steps[1]?.request).toEqual({ open: false, reason: 'none', trigger: B });
	});

	it('close: renaming another trigger leaves the popup open', () => {
		const context = { ...brnDefaultContext(false), triggerRenamed: 'close' as const };
		const { state } = run([press(), rename(C, B)], context);
		expect(state.kind).toBe('open');
		expect(brnPopoverActiveTrigger(state)).toBe(A);
	});

	it('while closed, the last trigger is renamed, so focus after a later open by code still finds it', () => {
		const { steps } = run([
			press(),
			press(),
			{ type: 'exit-finished' },
			rename(),
			{ type: 'program-open', trigger: null },
			{ type: 'escape-key' },
		]);
		const close = steps.at(-1)?.commands ?? [];
		expect(close).toContainEqual(expect.objectContaining({ type: 'focus', trigger: B }));
	});

	it('follow: when the open row moves to another reused element, the popup keeps its id', () => {
		const { state, steps } = run([press(), recycle(true), { type: 'escape-key' }]);
		expect(steps[1]?.commands).toEqual([]);
		expect(brnPopoverActiveTrigger(steps[1]?.state ?? state)).toBe(A);
		expect(steps[2]?.request).toEqual({ open: false, reason: 'escape-key', trigger: A });
	});

	it('follow: when the open row leaves the reused elements, the popup acts as if its trigger was removed', () => {
		const { steps } = run([press(), recycle(false), { type: 'escape-key' }]);
		expect(steps[1]?.state).toMatchObject({ kind: 'open', owner: { kind: 'program', trigger: null, removed: A } });
		expect(steps[2]?.request).toEqual({ open: false, reason: 'escape-key', trigger: null });
	});

	it.each([true, false])('close: the popup closes when its element is reused (id kept: %s)', (kept) => {
		const context = { ...brnDefaultContext(false), triggerRenamed: 'close' as const };
		const { steps } = run([press(), recycle(kept)], context);
		expect(steps[1]?.state.kind).toBe('closing');
	});

	it('recycling another trigger leaves the popup alone', () => {
		const { steps } = run([press(), recycle(false, B)]);
		expect(steps[1]?.state).toMatchObject({ kind: 'open', owner: { trigger: A } });
	});
});
