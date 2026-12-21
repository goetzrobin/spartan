import {
	type BrnOwedReport,
	type BrnOwedReportsEvent,
	type BrnOwedReportsState,
	nextBrnOwedReports,
} from './brn-popover-owed-reports';

const closed: BrnOwedReport = {
	type: 'report-after-render',
	change: { open: false, reason: 'disabled', trigger: null },
	close: 1,
};
const completed: BrnOwedReport = { type: 'complete-after-render', open: false };

const states: { readonly [Kind in BrnOwedReportsState['kind']]: BrnOwedReportsState } = {
	settled: { kind: 'settled' },
	owing: { kind: 'owing', reports: [closed] },
	destroyed: { kind: 'destroyed' },
};
const events: { readonly [Type in BrnOwedReportsEvent['type']]: BrnOwedReportsEvent } = {
	'report-owed': { type: 'report-owed', report: completed },
	'render-ended': { type: 'render-ended' },
	'output-next': { type: 'output-next' },
	destroyed: { type: 'destroyed' },
};

type StateKind = keyof typeof states;
type EventType = keyof typeof events;

const table: { readonly [Kind in StateKind]: { readonly [Type in EventType]: readonly string[] } } = {
	settled: {
		'report-owed': ['owing complete-after-render', 'await-render-end'],
		'render-ended': ['settled'],
		'output-next': ['settled'],
		destroyed: ['destroyed'],
	},
	owing: {
		'report-owed': ['owing report-after-render complete-after-render'],
		'render-ended': ['settled', 'emit report-after-render'],
		'output-next': ['settled', 'emit report-after-render'],
		destroyed: ['destroyed'],
	},
	destroyed: {
		'report-owed': ['destroyed'],
		'render-ended': ['destroyed'],
		'output-next': ['destroyed'],
		destroyed: ['destroyed'],
	},
};

function outcome(state: BrnOwedReportsState, event: BrnOwedReportsEvent): string[] {
	const step = nextBrnOwedReports(state, event);
	const owed = step.state.kind === 'owing' ? step.state.reports.map((report) => ` ${report.type}`).join('') : '';
	const commands = step.commands.map((command) =>
		command.type === 'emit-report' ? `emit ${command.report.type}` : command.type,
	);
	return [`${step.state.kind}${owed}`, ...commands];
}

describe('the reports a popover owes its parent until the render has ended', () => {
	describe.each(Object.keys(states) as StateKind[])('from %s', (kind) => {
		it.each(Object.keys(events) as EventType[])('%s gives the listed state and commands', (type) => {
			expect(outcome(states[kind], events[type])).toEqual(table[kind][type]);
		});
	});

	it('emits several owed reports in the order they were owed', () => {
		const owing: BrnOwedReportsState = { kind: 'owing', reports: [closed, completed] };
		expect(nextBrnOwedReports(owing, { type: 'output-next' }).commands).toEqual([
			{ type: 'emit-report', report: closed },
			{ type: 'emit-report', report: completed },
		]);
	});
});
