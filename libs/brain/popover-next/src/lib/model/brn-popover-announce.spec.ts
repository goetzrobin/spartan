import { brnDefaultContext } from './brn-popover-context';
import type {
	BrnPopoverCommand,
	BrnPopoverContext,
	BrnPopoverEvent,
	BrnPopoverState,
	BrnPopoverStep,
} from './brn-popover-model';
import { toBrnTriggerId } from './brn-popover-model';
import { initialBrnPopoverState, nextBrnPopoverState } from './brn-popover-transition';

const T1 = toBrnTriggerId('t1');
const T2 = toBrnTriggerId('t2');
const announcing: BrnPopoverContext = { ...brnDefaultContext(false), announces: true };

const enter = (trigger = T1, delay = 300): BrnPopoverEvent => ({
	type: 'hover-enter',
	trigger,
	delay,
	via: 'hover',
	warm: false,
});
const openTimer: BrnPopoverEvent = { type: 'timer-elapsed', timer: 'hover-open', trigger: T1 };
const press: BrnPopoverEvent = {
	type: 'trigger-press',
	trigger: T1,
	input: 'mouse',
	action: 'activate',
	release: 'consumed',
};
const escape: BrnPopoverEvent = { type: 'escape-key' };
const exit: BrnPopoverEvent = { type: 'exit-finished' };

function announcementOf(command: BrnPopoverCommand): string[] {
	if (command.type === 'announce-opened') return [`opened ${command.by}`];
	if (command.type === 'announce-closed') return [`closed ${command.reason}`];
	if (command.type === 'announce-hidden') return ['hidden'];
	return [];
}

function announced(events: readonly BrnPopoverEvent[], context: BrnPopoverContext = announcing): string[][] {
	let state: BrnPopoverState = initialBrnPopoverState(false, context);
	const steps: BrnPopoverStep[] = [];
	for (const event of events) {
		const step = nextBrnPopoverState(state, event, context);
		steps.push(step);
		state = step.state;
	}
	return steps.map((step) => step.commands.flatMap(announcementOf));
}

describe('popover announcements', () => {
	it('announces a refused close of a removed owner as opened by program', () => {
		const removing: BrnPopoverContext = { ...announcing, ownerRemoved: 'close' };
		let state: BrnPopoverState = initialBrnPopoverState(false, removing);
		for (const event of [enter(), openTimer]) state = nextBrnPopoverState(state, event, removing).state;
		const step = nextBrnPopoverState(state, { type: 'trigger-removed', trigger: T1 }, removing);
		const refused = step.request === null ? null : step.refused;
		expect(refused?.kind === 'step' ? refused.commands : null).toEqual(
			expect.arrayContaining([{ type: 'announce-opened', by: 'program' }]),
		);
	});

	it('names whether the close it announces came from the removal of the owning trigger', () => {
		const closedWith = (events: readonly BrnPopoverEvent[], context: BrnPopoverContext) => {
			let state: BrnPopoverState = initialBrnPopoverState(false, context);
			const commands: BrnPopoverCommand[] = [];
			for (const event of events) {
				const step = nextBrnPopoverState(state, event, context);
				commands.push(...step.commands);
				state = step.state;
			}
			return commands.filter((command) => command.type === 'announce-closed');
		};
		expect(closedWith([enter(), openTimer, escape], announcing)).toEqual([
			{ type: 'announce-closed', reason: 'escape-key', cause: 'other' },
		]);
		const removing: BrnPopoverContext = { ...announcing, ownerRemoved: 'close' };
		expect(closedWith([enter(), openTimer, { type: 'trigger-removed', trigger: T1 }], removing)).toEqual([
			{ type: 'announce-closed', reason: 'none', cause: 'owner-removed' },
		]);
	});

	it('announces nothing unless the context asks for it', () => {
		expect(announced([enter(), openTimer, escape, exit], brnDefaultContext(false)).flat()).toEqual([]);
	});

	it('announces how it opened, that it closed, and that it is hidden, after the step commands', () => {
		expect(announced([enter(), openTimer, escape, exit])).toEqual([
			[],
			['opened hover'],
			['closed escape-key'],
			['hidden'],
		]);
		const step = nextBrnPopoverState(initialBrnPopoverState(false, announcing), press, announcing);
		expect(step.commands.slice(-2)).toEqual([
			{ type: 'announce-opened', by: 'press' },
			{ type: 'owner-changed', change: { kind: 'moved', from: null, to: T1 } },
		]);
	});

	it('announces an open by code as opened by program', () => {
		expect(announced([{ type: 'program-open', trigger: T1 }])).toEqual([['opened program']]);
	});

	it('announces a new owner as a new open, but not a pin that keeps the owner', () => {
		expect(announced([enter(), openTimer, { type: 'popup-press' }, enter(T2, 0)])).toEqual([
			[],
			['opened hover'],
			[],
			['opened hover'],
		]);
		expect(announced([enter(), openTimer, press])).toEqual([[], ['opened hover'], []]);
	});

	it('announces closed and hidden together when the popover goes at once', () => {
		expect(announced([enter(), openTimer, { type: 'destroyed' }])).toEqual([
			[],
			['opened hover'],
			['closed none', 'hidden'],
		]);
	});

	it('announces the reason of each close', () => {
		const closedBy = (event: BrnPopoverEvent) => announced([press, event])[1];
		expect(
			closedBy({ type: 'outside-press', pressed: { kind: 'none' }, target: 'page', moment: 'focus-settled' }),
		).toEqual(['closed outside-press']);
		expect(closedBy({ type: 'focus-out' })).toEqual(['closed focus-out']);
		expect(closedBy({ type: 'item-press' })).toEqual(['closed item-press']);
		expect(closedBy({ type: 'program-close' })).toEqual(['closed imperative-action']);
		expect(closedBy(press)).toEqual(['closed trigger-press']);
	});

	it('announces a reopen while closing as opened, without hidden', () => {
		expect(announced([enter(), openTimer, escape, press])).toEqual([
			[],
			['opened hover'],
			['closed escape-key'],
			['opened press'],
		]);
	});

	describe('the mount of the popup', () => {
		const keeping: BrnPopoverContext = { ...announcing, behaviorKeepsMounted: true };
		const keeps: BrnPopoverEvent = { type: 'behavior-keep-changed', keep: true };

		function types(step: BrnPopoverStep): string[] {
			return step.commands.map((command) => command.type);
		}

		it('is announced after the view is mounted and before the open is announced', () => {
			const step = nextBrnPopoverState(initialBrnPopoverState(false, announcing), press, announcing);
			const order = types(step);
			expect(order.indexOf('mount-view')).toBeGreaterThan(-1);
			expect(order.indexOf('announce-mounted')).toBeGreaterThan(order.indexOf('mount-view'));
			expect(order.indexOf('announce-opened')).toBe(order.indexOf('announce-mounted') + 1);
		});

		it('is announced when a closed popup starts to be kept mounted, and not again when that popup opens', () => {
			const kept = nextBrnPopoverState(initialBrnPopoverState(false, keeping), keeps, keeping);
			expect(types(kept)).toEqual(['mount-view', 'hide-view', 'announce-mounted']);
			const opened = nextBrnPopoverState(kept.state, press, keeping);
			expect(types(opened)).toContain('announce-opened');
			expect(types(opened)).not.toContain('announce-mounted');
		});

		it('is not announced when the popover ignores the request to keep it mounted', () => {
			const pending = nextBrnPopoverState(initialBrnPopoverState(false, keeping), { type: 'created-open' }, keeping);
			const ignored = nextBrnPopoverState(pending.state, keeps, keeping);
			expect(ignored.state).toBe(pending.state);
			expect(types(ignored)).toEqual([]);
		});

		it('is not announced for a popup that reopens while it closes, or that is kept after it closed', () => {
			let state: BrnPopoverState = initialBrnPopoverState(false, keeping);
			const seen: string[][] = [];
			for (const event of [press, escape, press, escape, exit, press]) {
				const step = nextBrnPopoverState(state, event, keeping);
				seen.push(types(step).filter((type) => type === 'announce-mounted'));
				state = step.state;
			}
			expect(seen).toEqual([['announce-mounted'], [], [], [], [], []]);
		});

		it('is not announced unless the context asks for announcements', () => {
			const silent = { ...brnDefaultContext(false), behaviorKeepsMounted: true };
			expect(types(nextBrnPopoverState(initialBrnPopoverState(false, silent), keeps, silent))).toEqual([
				'mount-view',
				'hide-view',
			]);
		});
	});
});
