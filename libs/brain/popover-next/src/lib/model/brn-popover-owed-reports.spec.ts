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

const states: { readonly [Row in BrnOwedReportsState['kind'] | 'owing/half-told']: BrnOwedReportsState } = {
	settled: { kind: 'settled' },
	owing: { kind: 'owing', next: details, rest: [{ type: 'change', open: false }] },
	'owing/half-told': {
		kind: 'owing',
		next: { type: 'change', open: false },
		rest: [{ type: 'complete', open: false }],
	},
	destroyed: { kind: 'destroyed' },
};
const events: { readonly [Type in BrnOwedReportsEvent['type']]: BrnOwedReportsEvent } = {
	'report-owed': { type: 'report-owed', report: completed },
	'next-output-taken': { type: 'next-output-taken' },
	'change-withdrawn': { type: 'change-withdrawn' },
	destroyed: { type: 'destroyed' },
};

type StateKind = keyof typeof states;
type EventType = keyof typeof events;

const table: { readonly [Kind in StateKind]: { readonly [Type in EventType]: string } } = {
	settled: {
		'report-owed': 'owing complete | await-render-end | -',
		'next-output-taken': 'settled | - | -',
		'change-withdrawn': 'settled | - | -',
		destroyed: 'destroyed | - | -',
	},
	owing: {
		'report-owed': 'owing change-details change complete | - | -',
		'next-output-taken': 'owing change | - | change-details',
		'change-withdrawn': 'settled | - | -',
		destroyed: 'destroyed | - | -',
	},
	'owing/half-told': {
		'report-owed': 'owing change complete complete | - | -',
		'next-output-taken': 'owing complete | - | change',
		'change-withdrawn': 'owing change complete | - | -',
		destroyed: 'destroyed | - | -',
	},
	destroyed: {
		'report-owed': 'destroyed | - | -',
		'next-output-taken': 'destroyed | - | -',
		'change-withdrawn': 'destroyed | - | -',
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

	it('keeps an owed completion when the change is withdrawn', () => {
		const owed = nextBrnOwedReports(states.owing, { type: 'report-owed', report: completed });
		const step = nextBrnOwedReports(owed.state, { type: 'change-withdrawn' });
		expect(step.state).toEqual({ kind: 'owing', next: { type: 'complete', open: false }, rest: [] });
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
