import { nextBrnFormControlState } from './brn-form-control-steps';
import { context, starts, type TestEvent } from './brn-form-control-table-fixture.test';

const neverComparable = {
	...context,
	equal: (): boolean => {
		throw new Error('comparison failed');
	},
};

describe('form control: a value that arrives while the form is told about a change', () => {
	it.each<TestEvent>([
		{ type: 'value-input-changed', value: false },
		{ type: 'form-value-written', value: false },
		{ type: 'program-value-set', value: false },
	])('is held without a comparison ($type)', (event) => {
		const step = nextBrnFormControlState(starts['ready/input-and-form/reporting'], event, neverComparable);
		expect(step.state).toMatchObject({ value: true, pending: { held: { kind: 'value', value: false } } });
	});

	it('is handed back without a comparison, before the changes that wait', () => {
		const step = nextBrnFormControlState(
			starts['ready/form/reporting/held-and-queued'],
			{ type: 'change-reported', id: 1, write: 'written' },
			neverComparable,
		);
		expect(step.state).toMatchObject({ value: true, pending: { kind: 'resuming', queued: [{ value: false }] } });
		expect(step.commands.map(({ type }) => type).slice(0, 4)).toEqual([
			'await-field-render',
			'release-held-write',
			'release-told',
			'resume-queue',
		]);
	});
});
