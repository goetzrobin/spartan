import { byTestId, renderQuestionnaire } from './brn-questionnaire-testing.test';

const item = (testId: string) => byTestId<HTMLFieldSetElement>(testId);

describe('BrnQuestionnaire duplicate item names', () => {
	it('keeps only the newest of two rendered items with the same name, as shadcn and 1.x do [ng-qst-4]', async () => {
		await renderQuestionnaire(`
			<form brnQuestionnaire data-testid="root" defaultItem="same">
				<div brnQuestionnaireProgress #progress="brnQuestionnaireProgress" data-testid="progress">{{ progress.label() }}</div>
				<fieldset brnQuestionnaireItem data-testid="older" name="same"><legend brnQuestionnaireTitle>Older</legend></fieldset>
				<fieldset brnQuestionnaireItem data-testid="newer" name="same"><legend brnQuestionnaireTitle>Newer</legend></fieldset>
				<fieldset brnQuestionnaireItem data-testid="other" name="other"><legend brnQuestionnaireTitle>Other</legend></fieldset>
			</form>
		`);

		expect(byTestId('progress').textContent?.trim()).toBe('Question 1 of 2');
		expect(item('newer').hasAttribute('data-active')).toBe(true);
		expect(item('older').hasAttribute('data-active')).toBe(false);
		expect(byTestId('root').dataset['total']).toBe('2');
	});
});
