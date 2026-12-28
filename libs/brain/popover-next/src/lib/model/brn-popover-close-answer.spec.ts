import { brnDefaultContext } from './brn-popover-context';
import type { BrnPopoverContext, BrnPopoverEvent, BrnPopoverState, BrnPopoverStep } from './brn-popover-model';
import { brnPopoverReason } from './brn-popover-reason';
import { initialBrnPopoverState, nextBrnPopoverState } from './brn-popover-transition';

const controlled = brnDefaultContext(true);
const open: BrnPopoverEvent = { type: 'open-input', open: true };
const accept: BrnPopoverEvent = { type: 'open-input', open: false };
const close: BrnPopoverEvent = { type: 'program-close' };
const unmount: BrnPopoverEvent = { type: 'program-unmount' };
const escape: BrnPopoverEvent = { type: 'escape-key' };
const hold = (number: number): BrnPopoverEvent => ({ type: 'hold', close: number });

function run(events: readonly BrnPopoverEvent[], context: BrnPopoverContext = controlled): BrnPopoverStep {
	const start: BrnPopoverStep = { state: initialBrnPopoverState(false, context), commands: [], request: null };
	return events.reduce<BrnPopoverStep>((step, event) => nextBrnPopoverState(step.state, event, context), start);
}

function exitOf(state: BrnPopoverState): string | null {
	return state.kind === 'open' ? (state.closeRequested?.exit ?? null) : null;
}

function completions(step: BrnPopoverStep): number {
	return step.commands.filter((command) => command.type === 'complete-after-render' && !command.open).length;
}

describe('an unmount that is asked for before the parent has answered the close', () => {
	it.each([
		['a close', [open, close, unmount]],
		['a close that holds its popup', [open, close, hold(1), unmount]],
	] as const)('unmounts at once and completes once when the parent accepts %s', (_name, events) => {
		expect(exitOf(run(events).state)).toBe('at-once');
		const accepted = run([...events, accept]);
		expect(accepted.state).toMatchObject({ kind: 'closed', kept: false });
		expect(accepted.commands).toContainEqual({ type: 'unmount-view' });
		expect(completions(accepted)).toBe(1);
		expect(accepted.request).toBeNull();
	});

	it('asks for nothing and unmounts nothing while the parent has not answered', () => {
		expect(run([open, close, unmount])).toMatchObject({ state: { kind: 'open' }, commands: [], request: null });
	});

	it('is not taken back by a hold that comes after it', () => {
		expect(exitOf(run([open, close, unmount, hold(1)]).state)).toBe('at-once');
	});

	it('is dropped by the next close request, which plays its exit', () => {
		expect(exitOf(run([open, close, unmount, escape]).state)).toBe('unmount');
		expect(run([open, close, unmount, escape, accept]).state).toMatchObject({ kind: 'closing', exit: 'unmount' });
	});

	it('changes nothing on an open popover that nothing asked to close', () => {
		const opened = run([open]).state;
		expect(nextBrnPopoverState(opened, unmount, controlled)).toEqual({ state: opened, commands: [], request: null });
	});

	it('is dropped when the popover is suspended, which plays its exit', () => {
		const suspended = run([open, close, unmount, { type: 'suspended-input', suspended: true, open: true }]);
		expect(suspended.state).toMatchObject({ kind: 'closing', exit: 'unmount', end: 'suspended' });
	});

	it.each([
		['a pending request', [open, escape], 'escape-key', 'closing'],
		['a released request', [open, escape, unmount], 'escape-key', 'suspended'],
		['no request', [open], 'none', 'closing'],
	] as const)('closes for %s when the parent suspends it in the same render', (_name, events, reason, kind) => {
		const step = run([...events, { type: 'suspended-input', suspended: true, open: false }]);
		expect(step.state.kind).toBe(kind);
		expect(brnPopoverReason(step.state)).toBe(reason);
		expect(step.commands.some((command) => command.type === 'report-after-render')).toBe(false);
	});

	it('gives focus to the control an outside press asked for when the parent also suspends it', () => {
		const control = {} as HTMLElement;
		const press: BrnPopoverEvent = {
			type: 'outside-press',
			pressed: { kind: 'control', element: control },
			target: 'page',
			moment: 'focus-settled',
		};
		const step = run([open, press, { type: 'suspended-input', suspended: true, open: false }]);
		expect(step.commands).toContainEqual({ type: 'focus', target: 'pressed-control', control });
	});

	it('unmounts the popup of a keepMounted popover too, as an unmount while it closes does', () => {
		const keeping = { ...controlled, keepMounted: true };
		expect(run([open, close, unmount, accept], keeping).state).toMatchObject({ kind: 'closed', kept: false });
		expect(run([open, close, accept, unmount], keeping).state).toMatchObject({ kind: 'closed', kept: false });
	});
});
