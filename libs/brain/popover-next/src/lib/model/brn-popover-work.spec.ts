import { type BrnPopoverJob, nextBrnPopoverWork } from './brn-popover-work';

describe('the work of one popover event', () => {
	it('is done in the order in which it was decided', () => {
		const jobs: readonly BrnPopoverJob[] = [
			{ type: 'run-command', command: { type: 'enter-tree' } },
			{ type: 'emit-open-change', open: true },
			{ type: 'tear-down' },
		];
		expect(nextBrnPopoverWork(null, { type: 'work-decided', jobs })).toEqual({
			state: null,
			commands: jobs,
			result: null,
		});
	});
});
