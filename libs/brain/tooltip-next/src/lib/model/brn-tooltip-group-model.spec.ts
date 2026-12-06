import {
	BRN_TOOLTIP_GROUP_COLD,
	type BrnTooltipGroupEvent,
	type BrnTooltipGroupState,
	type BrnTooltipGroupStep,
	brnTooltipGroupWarm,
	nextBrnTooltipGroupState,
} from './brn-tooltip-group-model';

const opened: BrnTooltipGroupEvent = { type: 'member-opened' };
const closed: BrnTooltipGroupEvent = { type: 'member-closed', timeout: 400 };
const elapsed: BrnTooltipGroupEvent = { type: 'warm-window-elapsed' };

function run(events: readonly BrnTooltipGroupEvent[]): { state: BrnTooltipGroupState; steps: BrnTooltipGroupStep[] } {
	let state = BRN_TOOLTIP_GROUP_COLD;
	const steps: BrnTooltipGroupStep[] = [];
	for (const event of events) {
		const step = nextBrnTooltipGroupState(state, event);
		steps.push(step);
		state = step.state;
	}
	return { state, steps };
}

describe('tooltip group warm window', () => {
	it('is warm while a member is open, whatever the window', () => {
		expect(brnTooltipGroupWarm(run([opened]).state, true)).toBe(true);
		expect(brnTooltipGroupWarm(run([opened]).state, false)).toBe(false);
	});

	it('opens a window of the timeout when a member closes, and cools when it elapses', () => {
		const { state, steps } = run([opened, closed]);
		expect(state).toEqual({ kind: 'warm' });
		expect(steps[1]?.commands).toEqual([{ type: 'start-timer', timer: 'warm-window', ms: 400 }]);
		expect(brnTooltipGroupWarm(state, false)).toBe(true);
		const cooled = nextBrnTooltipGroupState(state, elapsed).state;
		expect(brnTooltipGroupWarm(cooled, false)).toBe(false);
	});

	it('ends the window when a member opens inside it', () => {
		const { state, steps } = run([opened, closed, opened]);
		expect(steps[2]?.commands).toEqual([{ type: 'cancel-timer', timer: 'warm-window' }]);
		expect(state).toEqual(BRN_TOOLTIP_GROUP_COLD);
	});

	it('restarts the window when another member closes inside it', () => {
		const { state, steps } = run([closed, closed]);
		expect(steps[1]?.commands).toEqual([{ type: 'start-timer', timer: 'warm-window', ms: 400 }]);
		expect(state).toEqual({ kind: 'warm' });
	});

	it('opens no window when the timeout is 0', () => {
		const { state, steps } = run([closed, { type: 'member-closed', timeout: 0 }]);
		expect(steps[1]?.commands).toEqual([{ type: 'cancel-timer', timer: 'warm-window' }]);
		expect(state).toEqual(BRN_TOOLTIP_GROUP_COLD);
	});

	it('stays cold when a window elapses while cold', () => {
		expect(run([elapsed]).state).toEqual(BRN_TOOLTIP_GROUP_COLD);
	});
});
