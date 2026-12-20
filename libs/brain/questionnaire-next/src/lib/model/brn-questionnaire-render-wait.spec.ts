import { describe, expect, it } from 'vitest';
import type { BrnQuestionnaireEvent, BrnQuestionnaireState } from './brn-questionnaire-model';
import { nextBrnQuestionnaireState } from './brn-questionnaire-steps';
import { columns, context, defined, starts } from './brn-questionnaire-table-fixture.test';
import { brnQuestionnaireData } from './brn-questionnaire-views';

type State = BrnQuestionnaireState<string, string, string, string>;
type Event = BrnQuestionnaireEvent<string, string, string, string>;

function step(state: State, event: Event, using = defined) {
	const update = nextBrnQuestionnaireState(state, event, using);
	return { state: update.state, types: update.commands.map((command) => command.type), commands: update.commands };
}

const ready: State = starts.ready;

const controlled: State = {
	...ready,
	answers: brnQuestionnaireData(ready).answers.map((entry) =>
		entry.facts.kind === 'input' ? { ...entry, text: 'kept', facts: { ...entry.facts, controlled: 'kept' } } : entry,
	),
};

describe('questionnaire render wait', () => {
	it('checks the definitions once, after the render that follows a change', () => {
		const changed = step(ready, columns['item-facts-changed']);
		expect(changed.types.filter((type) => type === 'await-render')).toHaveLength(1);
		expect(changed.types).not.toContain('warn');
		expect(brnQuestionnaireData(changed.state).render).toEqual({ kind: 'awaiting', check: true, restore: [] });

		const again = step(changed.state, columns['control-attached']);
		expect(again.types).not.toContain('await-render');

		const rendered = step(again.state, columns['render-awaited']);
		expect(rendered.commands).toContainEqual({
			type: 'warn',
			message: 'Item "a" has different required values in Root.items and Questionnaire.Item.',
		});
		expect(rendered.types).not.toContain('await-render');
		expect(brnQuestionnaireData(rendered.state).warned).toEqual([
			'Item "a" has different required values in Root.items and Questionnaire.Item.',
		]);
		expect(brnQuestionnaireData(rendered.state).render).toEqual({ kind: 'idle' });
	});

	it('waits for a render when the inputs change, even with the active item unchanged', () => {
		const changed = step(ready, columns['inputs-changed/unchanged']);
		expect(changed.types).toEqual(['await-render']);
		expect(brnQuestionnaireData(changed.state).render).toEqual({ kind: 'awaiting', check: true, restore: [] });
	});

	it('does not wait for a render without definitions or earlier warnings', () => {
		expect(step(ready, columns['item-facts-changed'], context).types).not.toContain('await-render');
		expect(step(ready, columns['render-awaited'], context).state).toBe(ready);
	});

	it('restores the controlled text of a rejected edit after the render', () => {
		const typed = step(controlled, columns['input-typed'], context);
		expect(typed.types).toEqual(['await-render']);
		expect(brnQuestionnaireData(typed.state).render).toEqual({ kind: 'awaiting', check: false, restore: ['b-other'] });

		const rendered = step(typed.state, columns['render-awaited'], context);
		expect(rendered.commands).toEqual([{ type: 'write-input', answer: 'b-other', text: 'kept' }]);
		expect(brnQuestionnaireData(rendered.state).render).toEqual({ kind: 'idle' });
	});
});
