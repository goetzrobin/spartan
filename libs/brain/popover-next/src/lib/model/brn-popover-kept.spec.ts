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

describe('a popup that a behavior keeps mounted', () => {
	const keeps: BrnPopoverEvent = { type: 'behavior-keep-changed', keep: true };
	const releases: BrnPopoverEvent = { type: 'behavior-keep-changed', keep: false };
	const behaviorKeeps = { ...brnDefaultContext(false), behaviorKeepsMounted: true };
	const inputKeeps = { ...brnDefaultContext(false), keepMounted: true };

	it('mounts the view hidden when the behavior starts to keep it, without the keepMounted input', () => {
		const step = nextBrnPopoverState(closed, keeps, behaviorKeeps);
		expect(step.state).toMatchObject({ kind: 'closed', kept: true });
		expect(step.commands).toEqual([{ type: 'mount-view' }, { type: 'hide-view' }]);
	});

	it('unmounts the view when the behavior stops keeping it and the input does not keep it', () => {
		const kept = nextBrnPopoverState(closed, keeps, behaviorKeeps).state;
		const step = nextBrnPopoverState(kept, releases, brnDefaultContext(false));
		expect(step.state).toMatchObject({ kind: 'closed', kept: false });
		expect(step.commands).toEqual([{ type: 'unmount-view' }]);
	});

	it('keeps the view when the behavior stops but the keepMounted input still keeps it', () => {
		const kept = nextBrnPopoverState(closed, keeps, behaviorKeeps).state;
		const step = nextBrnPopoverState(kept, releases, inputKeeps);
		expect(step.state).toBe(kept);
		expect(step.commands).toEqual([]);
	});

	it('keeps the view when the keepMounted input turns off but the behavior still keeps it', () => {
		const kept = nextBrnPopoverState(closed, keeps, behaviorKeeps).state;
		const step = nextBrnPopoverState(kept, { type: 'keep-mounted-input', keep: false }, behaviorKeeps);
		expect(step.state).toBe(kept);
		expect(step.commands).toEqual([]);
	});

	it('hides the view instead of unmounting it when a popup the behavior keeps finishes closing', () => {
		const opened = nextBrnPopoverState(closed, { type: 'program-open', trigger: null }, behaviorKeeps).state;
		const closing = nextBrnPopoverState(opened, { type: 'program-close' }, behaviorKeeps).state;
		const done = nextBrnPopoverState(closing, { type: 'exit-finished' }, behaviorKeeps);
		expect(done.state).toMatchObject({ kind: 'closed', kept: true });
		expect(done.commands.map((command) => command.type)).toContain('hide-view');
		expect(done.commands.map((command) => command.type)).not.toContain('unmount-view');
	});
});
