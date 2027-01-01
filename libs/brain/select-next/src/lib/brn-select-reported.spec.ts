import { brnSelectReported } from './brn-select-reported';
import type { BrnSelectProgramEvent } from './brn-select-runner';

function target(fail: boolean) {
	const sent: BrnSelectProgramEvent[] = [];
	const broken = (): void => {
		if (fail) throw new Error('app handler failed');
	};
	return {
		sent,
		target: {
			highlighted: broken,
			propose: broken,
			proposeQuery: broken,
			send: (event: BrnSelectProgramEvent): void => {
				sent.push(event);
			},
		},
	};
}

function commandOf(type: 'report-highlight' | 'propose-change' | 'propose-query') {
	switch (type) {
		case 'report-highlight': {
			return { type, key: null, index: -1, reason: 'none' } as const;
		}
		case 'propose-change': {
			return {
				type,
				value: { kind: 'single', value: 'a' },
				reason: 'none',
				cause: null,
				toggled: null,
			} as const;
		}
		case 'propose-query': {
			return { type, value: '', reason: 'popup-close' } as const;
		}
	}
}

describe('the outcome of a command that runs app code', () => {
	it.each([
		['report-highlight', 'highlight-reported'],
		['propose-change', 'change-proposed'],
		['propose-query', 'query-proposed'],
	] as const)('reports %s as emitted once the app code has run', (type, reported) => {
		const run = target(false);
		const command = commandOf(type);

		brnSelectReported(command, run.target);

		expect(run.sent).toEqual([{ type: reported, outcome: 'emitted' }]);
	});

	it.each([
		['report-highlight', 'highlight-reported'],
		['propose-change', 'change-proposed'],
		['propose-query', 'query-proposed'],
	] as const)('reports %s as failed and rethrows when the app code throws', (type, reported) => {
		const run = target(true);
		const command = commandOf(type);

		expect(() => brnSelectReported(command, run.target)).toThrow('app handler failed');
		expect(run.sent).toEqual([{ type: reported, outcome: 'failed' }]);
	});
});
