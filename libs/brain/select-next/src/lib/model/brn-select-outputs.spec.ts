import { brnSelectOutputsLast } from './brn-select-outputs';
import type { Step } from './brn-select-table-fixture.test';
import { starts, step } from './brn-select-table-fixture.test';

describe('brnSelectOutputsLast', () => {
	const base: Step = step(starts.open, { type: 'window-resized' });

	it('keeps only the last highlight report of a step and runs it after the other commands', () => {
		const result = brnSelectOutputsLast({
			...base,
			commands: [
				{ type: 'report-highlight', key: null, index: -1, reason: 'none' },
				{ type: 'focus-popup' },
				{ type: 'report-highlight', key: 'b', index: 1, reason: 'none' },
				{ type: 'focus-item', key: 'b', preventScroll: false },
			],
		});
		expect(result.commands.map((command) => command.type)).toEqual(['focus-popup', 'focus-item', 'report-highlight']);
	});

	it('refuses a step that would run two different app outputs', () => {
		expect(() =>
			brnSelectOutputsLast({
				...base,
				commands: [
					{ type: 'propose-query', value: '', reason: 'popup-close' },
					{ type: 'report-highlight', key: null, index: -1, reason: 'none' },
				],
			}),
		).toThrow('A select step ran propose-query and report-highlight.');
	});
});
