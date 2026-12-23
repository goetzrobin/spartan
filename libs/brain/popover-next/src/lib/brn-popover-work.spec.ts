import { BrnPopoverWork } from './brn-popover-work';
import type { BrnBubbleCommand } from './model/brn-popover-decision';
import type { BrnPopoverCommand } from './model/brn-popover-model';
import type { BrnPopoverJob } from './model/brn-popover-work';

const BUBBLE: BrnBubbleCommand = { type: 'bubble', event: { type: 'popup-tab', backward: false } };
const run = (type: 'enter-tree' | 'leave-tree' | 'announce-hidden'): BrnPopoverJob => ({
	type: 'run-command',
	command: { type },
});

describe('BrnPopoverWork', () => {
	function working(during: (command: BrnPopoverCommand, work: BrnPopoverWork) => void) {
		const done: string[] = [];
		const work: BrnPopoverWork = new BrnPopoverWork({
			runner: {
				run: ([command]) => {
					if (command === undefined) return;
					done.push(command.type);
					during(command, work);
				},
				destroy: () => done.push('destroyed'),
			},
			animations: { watch: () => done.push('watched') },
			popover: {
				nesting: { run: () => done.push('bubbled') },
				openChange: { emit: (open) => done.push(`open ${String(open)}`) },
				hover: { stop: () => done.push('hover stopped') },
			},
		});
		return { work, done };
	}

	it('finishes the work of one event before the work of an event that this work caused', () => {
		const { work, done } = working((command) => {
			if (command.type === 'enter-tree') work.do([run('leave-tree'), { type: 'emit-open-change', open: false }], []);
		});
		work.do([run('enter-tree'), run('announce-hidden'), { type: 'emit-open-change', open: true }], []);
		expect(done).toEqual(['enter-tree', 'announce-hidden', 'open true', 'leave-tree', 'open false']);
	});

	it('still does the waiting work and the tear-down when a command throws, and throws its error', () => {
		const failure = new Error('enter-tree failed');
		const { work, done } = working((command) => {
			if (command.type !== 'enter-tree') return;
			work.do([run('leave-tree')], []);
			work.do([{ type: 'tear-down' }], []);
			throw failure;
		});
		expect(() => {
			work.do([run('enter-tree'), run('announce-hidden')], [BUBBLE]);
		}).toThrow(failure);
		expect(done).toEqual(['enter-tree', 'leave-tree', 'destroyed', 'hover stopped']);
	});

	it('tells the popover around it when its own work is done, also the work that this work caused', () => {
		const { work, done } = working((command) => {
			if (command.type === 'enter-tree') work.do([run('leave-tree')], [BUBBLE]);
		});
		work.do([run('enter-tree')], [BUBBLE]);
		expect(done).toEqual(['enter-tree', 'leave-tree', 'bubbled', 'bubbled']);
	});
});
