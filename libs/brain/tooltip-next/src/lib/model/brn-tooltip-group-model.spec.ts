import { brnMs } from '@spartan-ng/brain/core';
import type { BrnPopoverOpenedBy } from '@spartan-ng/brain/popover-next';
import {
	type BrnTooltipGroupContext,
	type BrnTooltipGroupEvent,
	type BrnTooltipGroupState,
	type BrnTooltipGroupStep,
	brnTooltipGroupCold,
	brnTooltipGroupWarm,
	nextBrnTooltipGroupState,
} from './brn-tooltip-group-model';

type Member = 'a' | 'b' | 'c';

const windowed: BrnTooltipGroupContext = { timeout: brnMs(400) };
const instant: BrnTooltipGroupContext = { timeout: brnMs(0) };

const opened = (member: Member, by: BrnPopoverOpenedBy = 'hover'): BrnTooltipGroupEvent<Member> => ({
	type: 'member-opened',
	member,
	by,
});
const closed = (member: Member): BrnTooltipGroupEvent<Member> => ({ type: 'member-closed', member });
const hidden = (member: Member): BrnTooltipGroupEvent<Member> => ({ type: 'member-hidden', member });
const elapsed: BrnTooltipGroupEvent<Member> = { type: 'warm-window-elapsed' };

function run(
	events: readonly BrnTooltipGroupEvent<Member>[],
	context: BrnTooltipGroupContext = windowed,
	from: BrnTooltipGroupState<Member> = brnTooltipGroupCold(),
): { state: BrnTooltipGroupState<Member>; steps: BrnTooltipGroupStep<Member>[] } {
	let state = from;
	const steps: BrnTooltipGroupStep<Member>[] = [];
	for (const event of events) {
		const step = nextBrnTooltipGroupState(state, event, context);
		steps.push(step);
		state = step.state;
	}
	return { state, steps };
}

type Kind = BrnTooltipGroupState<Member>['kind'];
type EventType = BrnTooltipGroupEvent<Member>['type'];
type Column =
	EventType | 'member-opened/press' | 'member-opened/program' | 'member-hidden/open' | 'timeout-changed/zero';

const starts: { readonly [K in Kind]: BrnTooltipGroupState<Member> } = {
	cold: { kind: 'cold', fading: ['c'] },
	showing: { kind: 'showing', open: [{ member: 'a', by: 'hover' }], fading: ['c'] },
	warm: { kind: 'warm', fading: ['c'] },
};

const sent: { readonly [T in Column]: BrnTooltipGroupEvent<Member> } = {
	'member-opened': opened('b'),
	'member-opened/press': opened('b', 'press'),
	'member-opened/program': opened('b', 'program'),
	'member-hidden/open': hidden('a'),
	'member-closed': closed('a'),
	'member-trigger-removed': { type: 'member-trigger-removed', member: 'a' },
	'member-hidden': hidden('c'),
	'warm-window-elapsed': elapsed,
	'timeout-changed': { type: 'timeout-changed' },
	'timeout-changed/zero': { type: 'timeout-changed' },
};

const contextOf = (column: Column): BrnTooltipGroupContext => (column === 'timeout-changed/zero' ? instant : windowed);

const openedColumns: { readonly [By in BrnPopoverOpenedBy]: Column } = {
	hover: 'member-opened',
	press: 'member-opened/press',
	program: 'member-opened/program',
};

const table: { readonly [K in Kind]: { readonly [T in Column]: readonly string[] } } = {
	cold: {
		'member-opened': ['showing', 'close-member'],
		'member-opened/press': ['showing'],
		'member-opened/program': ['showing'],
		'member-closed': ['cold'],
		'member-trigger-removed': ['cold'],
		'member-hidden': ['cold'],
		'member-hidden/open': ['cold'],
		'warm-window-elapsed': ['cold'],
		'timeout-changed': ['cold'],
		'timeout-changed/zero': ['cold'],
	},
	showing: {
		'member-opened': ['showing', 'close-member', 'close-member'],
		'member-opened/press': ['showing'],
		'member-opened/program': ['showing'],
		'member-closed': ['warm', 'start-timer'],
		'member-trigger-removed': ['cold'],
		'member-hidden': ['showing'],
		'member-hidden/open': ['cold'],
		'warm-window-elapsed': ['showing'],
		'timeout-changed': ['showing'],
		'timeout-changed/zero': ['showing'],
	},
	warm: {
		'member-opened': ['showing', 'cancel-timer', 'close-member'],
		'member-opened/press': ['showing', 'cancel-timer'],
		'member-opened/program': ['showing', 'cancel-timer'],
		'member-closed': ['warm'],
		'member-trigger-removed': ['warm'],
		'member-hidden': ['warm'],
		'member-hidden/open': ['warm'],
		'warm-window-elapsed': ['cold'],
		'timeout-changed': ['warm', 'start-timer'],
		'timeout-changed/zero': ['cold', 'cancel-timer'],
	},
};

describe('tooltip group transition table', () => {
	it('has a member-opened column for every BrnPopoverOpenedBy', () => {
		for (const [by, column] of Object.entries(openedColumns)) {
			expect(sent[column]).toMatchObject({ type: 'member-opened', by });
		}
	});

	it.each(
		(Object.keys(table) as Kind[]).flatMap((kind) =>
			(Object.keys(sent) as Column[]).map((type) => [kind, type] as const),
		),
	)('%s × %s gives the listed kind and commands', (kind, type) => {
		const step = nextBrnTooltipGroupState(starts[kind], sent[type], contextOf(type));
		expect([step.state.kind, ...step.commands.map((command) => command.type)]).toEqual(table[kind][type]);
	});
});

describe('tooltip group', () => {
	it('is warm while a member is open or the window runs, and only with a timeout', () => {
		const { state } = run([opened('a')]);
		expect(state).toEqual({ kind: 'showing', open: [{ member: 'a', by: 'hover' }], fading: [] });
		expect(brnTooltipGroupWarm(state, windowed)).toBe(true);
		expect(brnTooltipGroupWarm(state, instant)).toBe(false);
		expect(brnTooltipGroupWarm(brnTooltipGroupCold(), windowed)).toBe(false);
	});

	it('opens a window of the timeout when the last open member closes, and cools when it elapses', () => {
		const { state, steps } = run([opened('a'), closed('a')]);
		expect(state).toEqual({ kind: 'warm', fading: ['a'] });
		expect(steps[1]?.commands).toEqual([{ type: 'start-timer', timer: 'warm-window', ms: 400 }]);
		const cooled = nextBrnTooltipGroupState(state, elapsed, windowed);
		expect(cooled.state).toEqual({ kind: 'cold', fading: ['a'] });
		expect(brnTooltipGroupWarm(cooled.state, windowed)).toBe(false);
	});

	it('ends the window when a member opens inside it', () => {
		const { state, steps } = run([opened('a'), closed('a'), hidden('a'), opened('b')]);
		expect(steps[3]?.commands).toEqual([{ type: 'cancel-timer', timer: 'warm-window' }]);
		expect(state).toEqual({ kind: 'showing', open: [{ member: 'b', by: 'hover' }], fading: [] });
	});

	it('closes an open sibling when a member opens by hover, and stays showing without a window while it closes', () => {
		const { state, steps } = run([opened('a'), opened('b')]);
		expect(steps[1]?.commands).toEqual([{ type: 'close-member', member: 'a', reason: 'sibling-open' }]);
		const after = nextBrnTooltipGroupState(state, closed('a'), windowed);
		expect(after.commands).toEqual([]);
		expect(after.state).toEqual({ kind: 'showing', open: [{ member: 'b', by: 'hover' }], fading: ['a'] });
	});

	it('ends the exit of a fading sibling when a member opens by hover', () => {
		const { steps } = run([opened('a'), closed('a'), opened('b')], instant);
		expect(steps[1]?.state).toEqual({ kind: 'cold', fading: ['a'] });
		expect(steps[2]?.commands).toEqual([{ type: 'close-member', member: 'a', reason: 'sibling-open' }]);
	});

	it('leaves siblings open when a member opens by press or program, and never closes a program-opened sibling', () => {
		expect(run([opened('a'), opened('b', 'press')]).steps[1]?.commands).toEqual([]);
		expect(run([opened('a'), opened('b', 'program')]).steps[1]?.commands).toEqual([]);
		expect(run([opened('a', 'program'), opened('b')]).steps[1]?.commands).toEqual([]);
		expect(run([opened('a', 'press'), opened('b')]).steps[1]?.commands).toEqual([
			{ type: 'close-member', member: 'a', reason: 'sibling-open' },
		]);
	});

	it('updates an open member that opens again, without closing it', () => {
		const { state, steps } = run([opened('a', 'program'), opened('a')]);
		expect(steps[1]?.commands).toEqual([]);
		expect(state).toEqual({ kind: 'showing', open: [{ member: 'a', by: 'hover' }], fading: [] });
	});

	it('restarts the window for a changed timeout, and cools at once when it changes to 0', () => {
		const { state } = run([opened('a'), closed('a')]);
		const longer = nextBrnTooltipGroupState(state, { type: 'timeout-changed' }, { timeout: brnMs(1000) });
		expect(longer).toEqual({
			state: { kind: 'warm', fading: ['a'] },
			commands: [{ type: 'start-timer', timer: 'warm-window', ms: 1000 }],
		});
		const zero = nextBrnTooltipGroupState(state, { type: 'timeout-changed' }, instant);
		expect(zero).toEqual({
			state: { kind: 'cold', fading: ['a'] },
			commands: [{ type: 'cancel-timer', timer: 'warm-window' }],
		});
	});

	it('opens no window when the last open member closes because its trigger was removed', () => {
		const removed: BrnTooltipGroupEvent<Member> = { type: 'member-trigger-removed', member: 'a' };
		const { state, steps } = run([opened('a'), opened('c', 'program'), removed]);
		expect(state).toEqual({ kind: 'showing', open: [{ member: 'c', by: 'program' }], fading: ['a'] });
		const last = run([opened('a'), removed]);
		expect(last.steps[1]?.commands).toEqual([]);
		expect(last.state).toEqual({ kind: 'cold', fading: ['a'] });
		expect(steps[2]?.commands).toEqual([]);
	});

	it('opens no window when the timeout is 0', () => {
		const { state, steps } = run([opened('a'), closed('a')], instant);
		expect(steps[1]?.commands).toEqual([]);
		expect(state).toEqual({ kind: 'cold', fading: ['a'] });
	});

	it('forgets a member once it is hidden, and cools when the last open member goes without closing', () => {
		expect(run([opened('a'), closed('a'), hidden('a')]).state).toEqual({ kind: 'warm', fading: [] });
		expect(run([opened('a'), hidden('a')]).state).toEqual({ kind: 'cold', fading: [] });
		expect(run([opened('a'), opened('c', 'program'), hidden('a')]).state).toEqual({
			kind: 'showing',
			open: [{ member: 'c', by: 'program' }],
			fading: [],
		});
	});

	it('records a member that closes while the group is not showing it as fading, without a window', () => {
		const { state, steps } = run([closed('a')]);
		expect(steps[0]?.commands).toEqual([]);
		expect(state).toEqual({ kind: 'cold', fading: ['a'] });
	});
});
