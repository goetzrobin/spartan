import {
	type BrnTooltipGroupEvent,
	type BrnTooltipGroupState,
	type BrnTooltipGroupStep,
	type BrnTooltipOpenedBy,
	brnTooltipGroupCold,
	brnTooltipGroupWarm,
	nextBrnTooltipGroupState,
} from './brn-tooltip-group-model';

type Member = 'a' | 'b' | 'c';

const opened = (member: Member, by: BrnTooltipOpenedBy = 'hover'): BrnTooltipGroupEvent<Member> => ({
	type: 'member-opened',
	member,
	by,
});
const closed = (member: Member, timeout = 400): BrnTooltipGroupEvent<Member> => ({
	type: 'member-closed',
	member,
	timeout,
});
const hidden = (member: Member): BrnTooltipGroupEvent<Member> => ({ type: 'member-hidden', member });
const elapsed: BrnTooltipGroupEvent<Member> = { type: 'warm-window-elapsed' };

function run(
	events: readonly BrnTooltipGroupEvent<Member>[],
	from: BrnTooltipGroupState<Member> = brnTooltipGroupCold(),
): { state: BrnTooltipGroupState<Member>; steps: BrnTooltipGroupStep<Member>[] } {
	let state = from;
	const steps: BrnTooltipGroupStep<Member>[] = [];
	for (const event of events) {
		const step = nextBrnTooltipGroupState(state, event);
		steps.push(step);
		state = step.state;
	}
	return { state, steps };
}

describe('tooltip group', () => {
	it('is warm while a member is open', () => {
		const { state } = run([opened('a')]);
		expect(state).toEqual({ kind: 'showing', open: [{ member: 'a', by: 'hover' }], fading: [] });
		expect(brnTooltipGroupWarm(state)).toBe(true);
		expect(brnTooltipGroupWarm(brnTooltipGroupCold())).toBe(false);
	});

	it('opens a window of the timeout when the last open member closes, and cools when it elapses', () => {
		const { state, steps } = run([opened('a'), closed('a')]);
		expect(state).toEqual({ kind: 'warm', fading: ['a'] });
		expect(steps[1]?.commands).toEqual([{ type: 'start-timer', timer: 'warm-window', ms: 400 }]);
		const cooled = nextBrnTooltipGroupState(state, elapsed);
		expect(cooled.state).toEqual({ kind: 'cold', fading: ['a'] });
		expect(brnTooltipGroupWarm(cooled.state)).toBe(false);
	});

	it('ends the window when a member opens inside it', () => {
		const { state, steps } = run([opened('a'), closed('a'), hidden('a'), opened('b')]);
		expect(steps[3]?.commands).toEqual([{ type: 'cancel-timer', timer: 'warm-window' }]);
		expect(state).toEqual({ kind: 'showing', open: [{ member: 'b', by: 'hover' }], fading: [] });
	});

	it('closes an open sibling when a member opens by hover, and stays showing without a window while it closes', () => {
		const { state, steps } = run([opened('a'), opened('b')]);
		expect(steps[1]?.commands).toEqual([{ type: 'close-member', member: 'a', reason: 'sibling-opened' }]);
		const after = nextBrnTooltipGroupState(state, closed('a'));
		expect(after.commands).toEqual([]);
		expect(after.state).toEqual({ kind: 'showing', open: [{ member: 'b', by: 'hover' }], fading: ['a'] });
	});

	it('ends the exit of a fading sibling when a member opens by hover', () => {
		const { steps } = run([opened('a'), closed('a', 0), opened('b')]);
		expect(steps[1]?.state).toEqual({ kind: 'cold', fading: ['a'] });
		expect(steps[2]?.commands).toEqual([{ type: 'close-member', member: 'a', reason: 'sibling-opened' }]);
	});

	it('leaves siblings open when a member opens by press or program, and never closes a program-opened sibling', () => {
		expect(run([opened('a'), opened('b', 'press')]).steps[1]?.commands).toEqual([]);
		expect(run([opened('a'), opened('b', 'program')]).steps[1]?.commands).toEqual([]);
		expect(run([opened('a', 'program'), opened('b')]).steps[1]?.commands).toEqual([]);
		expect(run([opened('a', 'press'), opened('b')]).steps[1]?.commands).toEqual([
			{ type: 'close-member', member: 'a', reason: 'sibling-opened' },
		]);
	});

	it('updates an open member that opens again, without closing it', () => {
		const { state, steps } = run([opened('a', 'program'), opened('a')]);
		expect(steps[1]?.commands).toEqual([]);
		expect(state).toEqual({ kind: 'showing', open: [{ member: 'a', by: 'hover' }], fading: [] });
	});

	it('opens no window when the timeout is 0', () => {
		const { state, steps } = run([opened('a'), closed('a', 0)]);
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

	it('ignores a window that elapses while cold or showing', () => {
		expect(run([elapsed]).state).toEqual(brnTooltipGroupCold());
		expect(run([opened('a'), elapsed]).state).toEqual({
			kind: 'showing',
			open: [{ member: 'a', by: 'hover' }],
			fading: [],
		});
	});

	it('records a member that closes while the group is not showing it as fading, without a window', () => {
		const { state, steps } = run([closed('a')]);
		expect(steps[0]?.commands).toEqual([]);
		expect(state).toEqual({ kind: 'cold', fading: ['a'] });
	});
});
