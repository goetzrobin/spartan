import { describe, expect, it } from 'vitest';
import { defined, outcomeOf } from './brn-questionnaire-table-fixture.test';

const reported = (name: string) =>
	`[{"type":"report-item","name":"${name}"},{"type":"focus-item","item":"item-${name}"}]`;

describe('questionnaire initial navigation', () => {
	it('activates the first item on the first render without a report or a focus [qst-21]', () => {
		expect(outcomeOf('mounting/seen', 'rendered')).toBe('ready/seen | active a | focus none | a[] b[] | accepted | []');
	});

	it('activates the initial item of the definitions without a report [qst-21]', () => {
		expect(outcomeOf('mounting', 'inputs-changed/unchanged', { definitions: defined.definitions })).toBe(
			'mounting/seen | active a | focus none |  | awaiting render check restore [] | accepted | []',
		);
	});

	it('reports and focuses the first item on the first render with initialNavigation [ng-qst-1]', () => {
		expect(outcomeOf('mounting/seen', 'rendered', { initialNavigation: true })).toBe(
			`ready/seen | active a | focus none | a[] b[] | accepted | ${reported('a')}`,
		);
	});

	it('reports the initial item of the definitions with initialNavigation [ng-qst-1]', () => {
		expect(
			outcomeOf('mounting', 'inputs-changed/unchanged', { definitions: defined.definitions, initialNavigation: true }),
		).toBe(
			'mounting/seen | active a | focus a:item |  | awaiting render check restore [] | accepted | [{"type":"report-item","name":"a"}]',
		);
	});
});
