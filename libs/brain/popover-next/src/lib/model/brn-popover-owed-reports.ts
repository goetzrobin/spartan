import type { BrnPopoverCommand } from './brn-popover-command';
import type { BrnPopoverChange } from './brn-popover-step-model';

export type BrnOwedReport = Extract<BrnPopoverCommand, { type: 'complete-after-render' | 'report-after-render' }>;

export type BrnOwedOutput =
	| { readonly type: 'change-details'; readonly change: BrnPopoverChange; readonly close: number }
	| { readonly type: 'change'; readonly open: boolean }
	| { readonly type: 'complete'; readonly open: boolean };

export type BrnOwedReportsState =
	| { readonly kind: 'settled' }
	| { readonly kind: 'owing'; readonly next: BrnOwedOutput; readonly rest: readonly BrnOwedOutput[] }
	| { readonly kind: 'destroyed' };

export type BrnOwedReportsEvent =
	| { readonly type: 'report-owed'; readonly report: BrnOwedReport }
	| { readonly type: 'next-output-taken' }
	| { readonly type: 'change-withdrawn' }
	| { readonly type: 'destroyed' };

export type BrnOwedReportsOutsideEvent = never;

export interface BrnOwedReportsCommand {
	readonly type: 'await-render-end';
}

export interface BrnOwedReportsStep {
	readonly state: BrnOwedReportsState;
	readonly commands: readonly BrnOwedReportsCommand[];
	readonly result: BrnOwedOutput | null;
}

function stays(state: BrnOwedReportsState): BrnOwedReportsStep {
	return { state, commands: [], result: null };
}

function owing(outputs: readonly BrnOwedOutput[]): BrnOwedReportsState {
	const [next, ...rest] = outputs;
	return next === undefined ? { kind: 'settled' } : { kind: 'owing', next, rest };
}

function outputsOf(report: BrnOwedReport): readonly BrnOwedOutput[] {
	switch (report.type) {
		case 'complete-after-render': {
			return [{ type: 'complete', open: report.open }];
		}
		case 'report-after-render': {
			return [
				{ type: 'change-details', change: report.change, close: report.close },
				{ type: 'change', open: report.change.open },
			];
		}
	}
}

function whileSettled(
	state: Extract<BrnOwedReportsState, { kind: 'settled' }>,
	event: BrnOwedReportsEvent,
): BrnOwedReportsStep {
	switch (event.type) {
		case 'report-owed': {
			return { state: owing(outputsOf(event.report)), commands: [{ type: 'await-render-end' }], result: null };
		}
		case 'next-output-taken':
		case 'change-withdrawn': {
			return stays(state);
		}
		case 'destroyed': {
			return stays({ kind: 'destroyed' });
		}
	}
}

function whileOwing(
	state: Extract<BrnOwedReportsState, { kind: 'owing' }>,
	event: BrnOwedReportsEvent,
): BrnOwedReportsStep {
	switch (event.type) {
		case 'report-owed': {
			return stays(owing([state.next, ...state.rest, ...outputsOf(event.report)]));
		}
		case 'change-withdrawn': {
			const told = state.next.type === 'change' ? [state.next] : [];
			const kept = [state.next, ...state.rest].filter((output) => output.type === 'complete');
			return stays(owing([...told, ...kept]));
		}
		case 'next-output-taken': {
			return { state: owing(state.rest), commands: [], result: state.next };
		}
		case 'destroyed': {
			return stays({ kind: 'destroyed' });
		}
	}
}

export function nextBrnOwedReports(state: BrnOwedReportsState, event: BrnOwedReportsEvent): BrnOwedReportsStep {
	switch (state.kind) {
		case 'settled': {
			return whileSettled(state, event);
		}
		case 'owing': {
			return whileOwing(state, event);
		}
		case 'destroyed': {
			return stays(state);
		}
	}
}
