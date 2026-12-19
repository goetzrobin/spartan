import { describe, expect, it } from 'vitest';
import {
	BRN_TOAST_NO_LABELS,
	type BrnToastLabelsEvent,
	type BrnToastLabelsState,
	brnToastLabelled,
	brnToastLabelsUpdate,
} from './brn-toast-labels';

const columns: Record<BrnToastLabelsEvent['type'], BrnToastLabelsEvent> = {
	'part-mounted': { type: 'part-mounted', part: 'title' },
	'part-unmounted': { type: 'part-unmounted', part: 'title' },
};

const rows: readonly BrnToastLabelsState[] = [
	BRN_TOAST_NO_LABELS,
	{ title: 1, description: 0 },
	{ title: 2, description: 1 },
	{ title: 0, description: 1 },
];

describe('BrnToast label parts transition table', () => {
	it('counts the mounted parts of each kind and never goes below none', () => {
		const table = rows.map((state) => Object.values(columns).map((event) => brnToastLabelsUpdate(state, event)));
		expect(table).toEqual([
			[
				{ title: 1, description: 0 },
				{ title: 0, description: 0 },
			],
			[
				{ title: 2, description: 0 },
				{ title: 0, description: 0 },
			],
			[
				{ title: 3, description: 1 },
				{ title: 1, description: 1 },
			],
			[
				{ title: 1, description: 1 },
				{ title: 0, description: 1 },
			],
		]);
	});

	it('labels the root while at least one part of the kind is mounted', () => {
		expect(rows.map((state) => [brnToastLabelled(state, 'title'), brnToastLabelled(state, 'description')])).toEqual([
			[false, false],
			[true, false],
			[true, true],
			[false, true],
		]);
	});
});
