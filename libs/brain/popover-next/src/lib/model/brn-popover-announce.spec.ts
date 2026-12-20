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
const press: BrnPopoverEvent = { type: 'trigger-press', trigger: T1, input: 'mouse', action: 'activate' };
const escape: BrnPopoverEvent = { type: 'escape-key' };
const exit: BrnPopoverEvent = { type: 'exit-finished' };

function announcementOf(command: BrnPopoverCommand): string[] {
	if (command.type === 'announce-opened') return [`opened ${command.by}`];
	if (command.type === 'announce-closed') return ['closed'];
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

	it('names the reason of the close it announces, and whether the owning trigger went', () => {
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
		expect(announced([enter(), openTimer, escape, exit])).toEqual([[], ['opened hover'], ['closed'], ['hidden']]);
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
			['closed', 'hidden'],
		]);
	});

	it('announces a reopen while closing as opened, without hidden', () => {
		expect(announced([enter(), openTimer, escape, press])).toEqual([
			[],
			['opened hover'],
			['closed'],
			['opened press'],
		]);
	});
});
