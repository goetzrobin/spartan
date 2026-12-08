import { brnDefaultContext } from './brn-popover-context';
import type { BrnPopoverEvent } from './brn-popover-model';
import { initialBrnPopoverState, nextBrnPopoverState } from './brn-popover-transition';

const settled: BrnPopoverEvent = { type: 'parts-settled', trigger: null };
const closed = initialBrnPopoverState(false, brnDefaultContext(false));

describe('a kept-mounted popup before its first open', () => {
	const keep: BrnPopoverEvent = { type: 'keep-mounted-input', keep: true };

	it('mounts the view hidden when keepMounted is given while closed', () => {
		const step = nextBrnPopoverState(closed, keep, { ...brnDefaultContext(false), keepMounted: true });
		expect(step.state).toMatchObject({ kind: 'closed', kept: true, openRequested: null });
		expect(step.commands).toEqual([{ type: 'mount-view' }, { type: 'hide-view' }]);
		expect(step.request).toBeNull();
	});

	it('shows the kept view on the first open instead of mounting it again', () => {
		const context = { ...brnDefaultContext(false), keepMounted: true };
		const kept = nextBrnPopoverState(closed, keep, context).state;
		const opened = nextBrnPopoverState(kept, { type: 'program-open', trigger: null }, context);
		expect(opened.state.kind).toBe('open');
		expect(opened.commands.map((command) => command.type)).toContain('show-view');
		expect(opened.commands.map((command) => command.type)).not.toContain('mount-view');
	});

	it('does nothing when the parts settle, or when keepMounted is given again once the view is kept', () => {
		const context = { ...brnDefaultContext(false), keepMounted: true };
		const plain = nextBrnPopoverState(closed, settled, context);
		expect(plain.state).toBe(closed);
		expect(plain.commands).toEqual([]);

		const kept = nextBrnPopoverState(closed, keep, context).state;
		const again = nextBrnPopoverState(kept, keep, context);
		expect(again.state).toBe(kept);
		expect(again.commands).toEqual([]);
	});

	it('does the same for a controlled popup', () => {
		const controlled = { ...brnDefaultContext(true), keepMounted: true };
		const step = nextBrnPopoverState(initialBrnPopoverState(false, controlled), keep, controlled);
		expect(step.commands).toEqual([{ type: 'mount-view' }, { type: 'hide-view' }]);
	});
});
