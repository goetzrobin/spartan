import { brnDefaultContext } from './brn-popover-context';
import type { BrnPopoverState } from './brn-popover-model';
import { brnCloseTaken } from './brn-popover-refuses-close';

describe('a close that its library does not take, when a cancelled one changes nothing', () => {
	it('leaves the state that was there and asks nobody', () => {
		const before: BrnPopoverState = { kind: 'destroyed' };
		const step = brnCloseTaken(
			before,
			{ type: 'escape-key' },
			{
				state: { kind: 'destroyed' },
				commands: [{ type: 'leave-tree' }],
				request: { open: false, reason: 'escape-key', trigger: null },
				refused: { kind: 'unchanged' },
			},
			{ ...brnDefaultContext(false), refusesClose: ['escape-key'] },
		);
		expect(step).toEqual({ state: before, commands: [], request: null });
		expect(step.state).toBe(before);
	});
});
