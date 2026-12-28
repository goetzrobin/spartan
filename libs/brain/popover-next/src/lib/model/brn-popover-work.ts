import type { BrnBubbleCommand } from './brn-popover-decision';
import type { BrnPopoverCommand, BrnPopoverState } from './brn-popover-model';

export type BrnPopoverJob =
	| { readonly type: 'run-command'; readonly command: BrnPopoverCommand }
	| { readonly type: 'emit-open-change'; readonly open: boolean }
	| { readonly type: 'watch-animations'; readonly before: BrnPopoverState; readonly after: BrnPopoverState }
	| { readonly type: 'bubble'; readonly bubble: BrnBubbleCommand }
	| { readonly type: 'tear-down' };

export type BrnPopoverWorkEvent = { readonly type: 'work-decided'; readonly jobs: readonly BrnPopoverJob[] };

export type BrnPopoverWorkOutsideEvent = never;

export interface BrnPopoverWorkStep {
	readonly state: null;
	readonly commands: readonly BrnPopoverJob[];
	readonly result: null;
}

export function nextBrnPopoverWork(state: null, event: BrnPopoverWorkEvent): BrnPopoverWorkStep {
	return { state, commands: event.jobs, result: null };
}
