import { brnProgram } from '@spartan-ng/brain/core';
import type { BrnPopoverAnimations } from './brn-popover-animations';
import type { BrnPopoverNesting } from './brn-popover-nesting';
import type { BrnPopoverRunner } from './brn-popover-runner';
import type { BrnBubbleCommand } from './model/brn-popover-decision';
import { type BrnPopoverJob, type BrnPopoverWorkEvent, nextBrnPopoverWork } from './model/brn-popover-work';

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
	private readonly _program = brnProgram<null, BrnPopoverWorkEvent, BrnPopoverJob, null>({
		initial: null,
		update: nextBrnPopoverWork,
		run: (job) => {
			runJob(this._workers, job);
		},
	});

	constructor(private readonly _workers: BrnPopoverWorkers) {}

	public do(jobs: readonly BrnPopoverJob[], bubbles: readonly BrnBubbleCommand[]): void {
		const outcome = this._program.send({ type: 'work-decided', jobs });
		for (const bubble of bubbles) {
			if (outcome.kind === 'queued') this._program.send({ type: 'work-decided', jobs: [{ type: 'bubble', bubble }] });
			else this._workers.popover.nesting.run(bubble);
		}
	}
}
