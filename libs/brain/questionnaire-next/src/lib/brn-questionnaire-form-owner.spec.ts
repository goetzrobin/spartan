import { byTestId, choiceTemplate, choose, renderQuestionnaire, type } from './brn-questionnaire-testing.test';

const template = (formAttributes: string) => `
	<form brnQuestionnaire data-testid="root" ${formAttributes} (submit)="submitted($event)">
		<fieldset brnQuestionnaireItem data-testid="scope" name="scope" required>
			<legend brnQuestionnaireTitle>Scope</legend>
			${choiceTemplate('scope-questions', 'questions', 'Questions')}
			<input brnQuestionnaireInput data-testid="scope-input" aria-label="Another direction" />
		</fieldset>
	</form>
`;

const form = () => byTestId<HTMLFormElement>('root');
const freeform = () => byTestId<HTMLInputElement>('scope-input');

describe('BrnQuestionnaire form owner of a freeform answer', () => {
	it('keeps the form its own id and submits a typed freeform answer with it [ng-qst-5]', async () => {
		await renderQuestionnaire(template('id="profile-form"'));
		expect(form().id).toBe('profile-form');
		expect(freeform().getAttribute('form')).toBe('');
		expect(freeform().form).toBeNull();

		await type(freeform(), 'A typed direction');

		expect(freeform().getAttribute('form')).toBe('profile-form');
		expect(freeform().form).toBe(form());
		expect(new FormData(form()).get('scope')).toBe('A typed direction');
	});

	it('gives a form without an id a generated one and submits a typed freeform answer with it [ng-qst-5]', async () => {
		await renderQuestionnaire(template(''));
		expect(form().id).toMatch(/^brn-questionnaire-/);

		await type(freeform(), 'A typed direction');

		expect(freeform().getAttribute('form')).toBe(form().id);
		expect(freeform().form).toBe(form());
		expect(new FormData(form()).get('scope')).toBe('A typed direction');
	});

	it('takes the freeform answer out of the form again when a fixed answer is chosen [ng-qst-5]', async () => {
		await renderQuestionnaire(template(''));
		await type(freeform(), 'A typed direction');

		await choose('scope-questions');

		expect(freeform().getAttribute('form')).toBe('');
		expect(freeform().form).toBeNull();
		expect(new FormData(form()).getAll('scope')).toEqual(['questions']);
	});
});
