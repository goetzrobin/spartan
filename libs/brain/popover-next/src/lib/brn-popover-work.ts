import { brnProgram } from '@spartan-ng/brain/core';
import type { BrnPopoverAnimations } from './brn-popover-animations';
import type { BrnPopoverNesting } from './brn-popover-nesting';
import type { BrnPopoverRunner } from './brn-popover-runner';
import type { BrnBubbleCommand } from './model/brn-popover-decision';
import type { BrnPopoverCommand, BrnPopoverState } from './model/brn-popover-model';

export type BrnPopoverJob =
	| { readonly type: 'run-command'; readonly command: BrnPopoverCommand }
	| { readonly type: 'emit-open-change'; readonly open: boolean }
	| { readonly type: 'watch-animations'; readonly before: BrnPopoverState; readonly after: BrnPopoverState }
	| { readonly type: 'bubble'; readonly bubble: BrnBubbleCommand }
	| { readonly type: 'tear-down' };

export interface BrnPopoverWorkers {
	readonly runner: Pick<BrnPopoverRunner, 'run' | 'destroy'>;
	readonly animations: Pick<BrnPopoverAnimations, 'watch'>;
	readonly popover: {
		readonly nesting: Pick<BrnPopoverNesting, 'run'>;
		readonly openChange: { emit(open: boolean): void };
		readonly hover: { stop(): void };
	};
}

function runJob({ runner, animations, popover }: BrnPopoverWorkers, job: BrnPopoverJob): void {
	switch (job.type) {
		case 'run-command': {
			runner.run([job.command]);
			return;
		}
		case 'emit-open-change': {
			popover.openChange.emit(job.open);
			return;
		}
		case 'watch-animations': {
			animations.watch(job.before, job.after);
			return;
		}
		case 'bubble': {
			popover.nesting.run(job.bubble);
			return;
		}
		case 'tear-down': {
			runner.destroy();
			popover.hover.stop();
			return;
		}
	}
}

export class BrnPopoverWork {
	private readonly _program = brnProgram<null, readonly BrnPopoverJob[], BrnPopoverJob, null>({
		initial: null,
		update: (state, jobs) => ({ state, commands: jobs, result: null }),
		run: (job) => {
			runJob(this._workers, job);
		},
	});

	constructor(private readonly _workers: BrnPopoverWorkers) {}

	public do(jobs: readonly BrnPopoverJob[]): void {
		this._program.send(jobs);
	}
}
