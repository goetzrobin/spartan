import { brnDefaultContext } from './brn-popover-context';
import type { BrnPopoverEvent } from './brn-popover-model';
import { initialBrnPopoverState, nextBrnPopoverState } from './brn-popover-transition';

const settled: BrnPopoverEvent = { type: 'parts-settled', trigger: null };
const closed = initialBrnPopoverState(false, brnDefaultContext(false));

describe('a kept-mounted popup before its first open', () => {
	it('mounts the view hidden once its parts settle', () => {
		const step = nextBrnPopoverState(closed, settled, { ...brnDefaultContext(false), keepMounted: true });
		expect(step.state).toMatchObject({ kind: 'closed', kept: true, openRequested: null });
		expect(step.commands).toEqual([{ type: 'mount-view' }, { type: 'hide-view' }]);
		expect(step.request).toBeNull();
	});

	it('shows the kept view on the first open instead of mounting it again', () => {
		const context = { ...brnDefaultContext(false), keepMounted: true };
		const kept = nextBrnPopoverState(closed, settled, context).state;
		const opened = nextBrnPopoverState(kept, { type: 'program-open', trigger: null }, context);
		expect(opened.state.kind).toBe('open');
		expect(opened.commands.map((command) => command.type)).toContain('show-view');
		expect(opened.commands.map((command) => command.type)).not.toContain('mount-view');
	});

	it('does nothing when the parts settle without keepMounted or once the view is kept', () => {
		const plain = nextBrnPopoverState(closed, settled, brnDefaultContext(false));
		expect(plain.state).toBe(closed);
		expect(plain.commands).toEqual([]);

		const context = { ...brnDefaultContext(false), keepMounted: true };
		const kept = nextBrnPopoverState(closed, settled, context).state;
		const again = nextBrnPopoverState(kept, settled, context);
		expect(again.state).toBe(kept);
		expect(again.commands).toEqual([]);
	});

	it('does the same for a controlled popup', () => {
		const controlled = { ...brnDefaultContext(true), keepMounted: true };
		const step = nextBrnPopoverState(initialBrnPopoverState(false, controlled), settled, controlled);
		expect(step.commands).toEqual([{ type: 'mount-view' }, { type: 'hide-view' }]);
	});
});
