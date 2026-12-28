import { BrnPopoverWork } from './brn-popover-work';
import type { BrnBubbleCommand } from './model/brn-popover-decision';
import type { BrnPopoverCommand } from './model/brn-popover-model';
import type { BrnPopoverJob } from './model/brn-popover-work';

const TAB: BrnBubbleCommand = { type: 'bubble', event: { type: 'popup-tab', backward: false } };
const ESCAPE: BrnBubbleCommand = { type: 'bubble', event: { type: 'escape-key' } };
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
				nesting: {
					run: (command) => done.push(command.type === 'bubble' ? `told of ${command.event.type}` : command.type),
				},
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
			work.do([run('enter-tree'), run('announce-hidden')], [TAB]);
		}).toThrow(failure);
		expect(done).toEqual(['enter-tree', 'leave-tree', 'destroyed', 'hover stopped']);
	});

	it('tells the popover around it when its own work is done: first of the inner event, then of its own', () => {
		const { work, done } = working((command) => {
			if (command.type === 'enter-tree') work.do([run('leave-tree')], [ESCAPE]);
		});
		work.do([run('enter-tree')], [TAB]);
		expect(done).toEqual(['enter-tree', 'leave-tree', 'told of escape-key', 'told of popup-tab']);
	});

	it('known difference: a command that throws keeps the bubble of its event back, but not when that event waited', () => {
		const { work, done } = working((command) => {
			if (command.type === 'enter-tree') work.do([run('leave-tree')], [ESCAPE]);
			if (command.type === 'leave-tree') throw new Error('leave-tree failed');
		});
		expect(() => {
			work.do([run('leave-tree')], [TAB]);
		}).toThrow('leave-tree failed');
		expect(done).toEqual(['leave-tree']);
		expect(() => {
			work.do([run('enter-tree')], []);
		}).toThrow('leave-tree failed');
		expect(done).toEqual(['leave-tree', 'enter-tree', 'leave-tree', 'told of escape-key']);
	});
});
