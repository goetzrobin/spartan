import {
	type BrnOwedOutput,
	type BrnOwedReport,
	type BrnOwedReportsEvent,
	type BrnOwedReportsState,
	nextBrnOwedReports,
} from './brn-popover-owed-reports';

const change = { open: false, reason: 'disabled', trigger: null } as const;
const closed: BrnOwedReport = { type: 'report-after-render', change, close: 1 };
const completed: BrnOwedReport = { type: 'complete-after-render', open: false };
const details: BrnOwedOutput = { type: 'change-details', change, close: 1 };

const states: { readonly [Kind in BrnOwedReportsState['kind']]: BrnOwedReportsState } = {
	settled: { kind: 'settled' },
	owing: { kind: 'owing', next: details, rest: [{ type: 'change', open: false }] },
	destroyed: { kind: 'destroyed' },
};
const events: { readonly [Type in BrnOwedReportsEvent['type']]: BrnOwedReportsEvent } = {
	'report-owed': { type: 'report-owed', report: completed },
	'next-output-taken': { type: 'next-output-taken' },
	destroyed: { type: 'destroyed' },
};

type StateKind = keyof typeof states;
type EventType = keyof typeof events;

const table: { readonly [Kind in StateKind]: { readonly [Type in EventType]: string } } = {
	settled: {
		'report-owed': 'owing complete | await-render-end | -',
		'next-output-taken': 'settled | - | -',
		destroyed: 'destroyed | - | -',
	},
	owing: {
		'report-owed': 'owing change-details change complete | - | -',
		'next-output-taken': 'owing change | - | change-details',
		destroyed: 'destroyed | - | -',
	},
	destroyed: {
		'report-owed': 'destroyed | - | -',
		'next-output-taken': 'destroyed | - | -',
		destroyed: 'destroyed | - | -',
	},
};

function outcome(state: BrnOwedReportsState, event: BrnOwedReportsEvent): string {
	const step = nextBrnOwedReports(state, event);
	const owed = step.state.kind === 'owing' ? [step.state.next, ...step.state.rest].map((output) => output.type) : [];
	const commands = step.commands.map((command) => command.type).join(' ');
	return `${[step.state.kind, ...owed].join(' ')} | ${commands || '-'} | ${step.result?.type ?? '-'}`;
}

describe('the reports a popover owes its parent until the render has ended', () => {
	describe.each(Object.keys(states) as StateKind[])('from %s', (kind) => {
		it.each(Object.keys(events) as EventType[])('%s gives the listed state, command and output', (type) => {
			expect(outcome(states[kind], events[type])).toBe(table[kind][type]);
		});
	});

	it('gives the details of a close, then the change itself, and is settled', () => {
		const owed = nextBrnOwedReports({ kind: 'settled' }, { type: 'report-owed', report: closed });
		const first = nextBrnOwedReports(owed.state, { type: 'next-output-taken' });
		const second = nextBrnOwedReports(first.state, { type: 'next-output-taken' });
		expect([first.result, second.result, second.state]).toEqual([
			details,
			{ type: 'change', open: false },
			{ kind: 'settled' },
		]);
	});
});
