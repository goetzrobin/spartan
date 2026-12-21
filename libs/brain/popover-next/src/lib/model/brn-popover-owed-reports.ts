import type { BrnPopoverCommand } from './brn-popover-command';

export type BrnOwedReport = Extract<BrnPopoverCommand, { type: 'complete-after-render' | 'report-after-render' }>;

export type BrnOwedReportsState =
	| { readonly kind: 'settled' }
	| { readonly kind: 'owing'; readonly reports: readonly BrnOwedReport[] }
	| { readonly kind: 'destroyed' };

export type BrnOwedReportsEvent =
	| { readonly type: 'report-owed'; readonly report: BrnOwedReport }
	| { readonly type: 'render-ended' }
	| { readonly type: 'output-next' }
	| { readonly type: 'destroyed' };

export type BrnOwedReportsOutsideEvent = never;

export type BrnOwedReportsCommand =
	{ readonly type: 'await-render-end' } | { readonly type: 'emit-report'; readonly report: BrnOwedReport };

export interface BrnOwedReportsStep {
	readonly state: BrnOwedReportsState;
	readonly commands: readonly BrnOwedReportsCommand[];
	readonly result: null;
}

type Owing = Extract<BrnOwedReportsState, { kind: 'owing' }>;

function stays(state: BrnOwedReportsState): BrnOwedReportsStep {
	return { state, commands: [], result: null };
}

function fromSettled(state: BrnOwedReportsState, event: BrnOwedReportsEvent): BrnOwedReportsStep {
	switch (event.type) {
		case 'report-owed': {
			return {
				state: { kind: 'owing', reports: [event.report] },
				commands: [{ type: 'await-render-end' }],
				result: null,
			};
		}
		case 'render-ended':
		case 'output-next': {
			return stays(state);
		}
		case 'destroyed': {
			return stays({ kind: 'destroyed' });
		}
	}
}

function fromOwing(state: Owing, event: BrnOwedReportsEvent): BrnOwedReportsStep {
	switch (event.type) {
		case 'report-owed': {
			return stays({ kind: 'owing', reports: [...state.reports, event.report] });
		}
		case 'render-ended':
		case 'output-next': {
			return {
				state: { kind: 'settled' },
				commands: state.reports.map((report) => ({ type: 'emit-report', report })),
				result: null,
			};
		}
		case 'destroyed': {
			return stays({ kind: 'destroyed' });
		}
	}
}

export function nextBrnOwedReports(state: BrnOwedReportsState, event: BrnOwedReportsEvent): BrnOwedReportsStep {
	switch (state.kind) {
		case 'settled': {
			return fromSettled(state, event);
		}
		case 'owing': {
			return fromOwing(state, event);
		}
		case 'destroyed': {
			return stays(state);
		}
	}
}
