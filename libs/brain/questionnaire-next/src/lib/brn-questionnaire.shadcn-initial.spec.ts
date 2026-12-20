import {
	byTestId,
	choiceInput,
	choose,
	click,
	itemTemplate,
	keydown,
	renderQuestionnaire,
} from './brn-questionnaire-testing.test';

const item = (name: string) => byTestId<HTMLFieldSetElement>(name);
const button = (name: string) => byTestId<HTMLButtonElement>(name);

describe('BrnQuestionnaire (shadcn first render)', () => {
	it('does not treat ArrowRight as an implicit skip [qst-20]', async () => {
		const statuses: string[] = [];
		await renderQuestionnaire(
			`
			<form brnQuestionnaire data-testid="root" defaultItem="optional">
				${itemTemplate('optional', '(statusChange)="status($event)"')}
				${itemTemplate('next', 'required')}
				<button brnQuestionnairePrevious data-testid="previous">Previous</button>
				<button brnQuestionnaireSkip data-testid="skip">Skip</button>
			</form>
		`,
			{ status: (value: string) => statuses.push(value) },
		);

		await keydown(item('optional'), 'ArrowRight');

		expect(item('optional').hasAttribute('data-active')).toBe(true);
		expect(item('optional').dataset['status']).toBe('unanswered');
		expect(statuses).toEqual([]);

		await click(button('skip'));
		await click(button('previous'));

		expect(item('optional').dataset['status']).toBe('skipped');
		expect(item('optional').getAttribute('aria-keyshortcuts')).toBe(
			'Meta+Enter Control+Enter ArrowUp ArrowDown ArrowRight',
		);

		await keydown(item('optional'), 'ArrowRight');

		expect(item('next').hasAttribute('data-active')).toBe(true);
	});

	it('records an intentional skip separately from an unanswered item [qst-32]', async () => {
		const statuses: string[] = [];
		await renderQuestionnaire(
			`
			<form brnQuestionnaire data-testid="root" defaultItem="plan" (submit)="submitted($event)">
				${itemTemplate('plan', 'required')}
				${itemTemplate('timing', '(statusChange)="status($event)"')}
				${itemTemplate('owner', 'required')}
				<button brnQuestionnairePrevious data-testid="previous">Previous</button>
				<button brnQuestionnaireSkip data-testid="skip">Skip</button>
				<button brnQuestionnaireNext data-testid="next">Next</button>
				<button brnQuestionnaireSubmit data-testid="submit">Submit</button>
			</form>
		`,
			{ status: (value: string) => statuses.push(value) },
		);

		expect(button('skip').hidden).toBe(true);

		await choose('plan-choice');
		await click(button('next'));

		expect(item('timing').dataset['status']).toBe('unanswered');
		expect(button('skip').hidden).toBe(false);
		expect(button('next').disabled).toBe(false);

		await choose('timing-choice');

		expect(item('timing').dataset['status']).toBe('answered');
		expect(button('next').disabled).toBe(false);

		await click(button('skip'));

		expect(item('owner').hasAttribute('data-active')).toBe(true);
		expect(choiceInput('timing-choice').checked).toBe(false);
		expect(statuses).toEqual(['answered', 'skipped']);

		await click(button('previous'));

		expect(item('timing').dataset['status']).toBe('skipped');
		expect(button('next').disabled).toBe(false);

		await choose('timing-choice');

		expect(item('timing').dataset['status']).toBe('answered');
		expect(statuses.at(-1)).toBe('answered');
	});
});
