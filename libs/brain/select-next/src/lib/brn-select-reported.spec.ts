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
			proposeQuery: broken,
			send: (event: BrnSelectProgramEvent): void => {
				sent.push(event);
			},
		},
	};
}

describe('the outcome of a command that runs app code', () => {
	it.each([
		['report-highlight', 'highlight-reported'],
		['propose-query', 'query-proposed'],
	] as const)('reports %s as emitted once the app code has run', (type, reported) => {
		const run = target(false);
		const command =
			type === 'report-highlight'
				? ({ type, key: null, index: -1, reason: 'none' } as const)
				: ({ type, value: '', reason: 'popup-close' } as const);

		brnSelectReported(command, run.target);

		expect(run.sent).toEqual([{ type: reported, outcome: 'emitted' }]);
	});

	it.each([
		['report-highlight', 'highlight-reported'],
		['propose-query', 'query-proposed'],
	] as const)('reports %s as failed and rethrows when the app code throws', (type, reported) => {
		const run = target(true);
		const command =
			type === 'report-highlight'
				? ({ type, key: null, index: -1, reason: 'none' } as const)
				: ({ type, value: '', reason: 'popup-close' } as const);

		expect(() => brnSelectReported(command, run.target)).toThrow('app handler failed');
		expect(run.sent).toEqual([{ type: reported, outcome: 'failed' }]);
	});
});
