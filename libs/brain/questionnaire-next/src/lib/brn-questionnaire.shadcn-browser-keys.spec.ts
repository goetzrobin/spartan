import { userEvent } from 'vitest/browser';
import { byTestId, choiceInput, choiceTemplate, renderQuestionnaire, settle } from './brn-questionnaire-testing.test';

const form = () => byTestId<HTMLFormElement>('root');
const input = (testId: string) => byTestId<HTMLInputElement>(testId);

async function press(keys: string): Promise<void> {
	await userEvent.keyboard(keys);
	await settle();
}

async function clickOn(target: HTMLElement): Promise<void> {
	await userEvent.click(target);
	await settle();
}

const definitionWarning = 'Choice order for item "answer" differs between Root.items';

describe('BrnQuestionnaire (shadcn browser keys)', () => {
	it('selects a composed choice through its label row [qst-54]', async () => {
		await renderQuestionnaire(`
			<form brnQuestionnaire data-testid="root" defaultItem="answer">
				<fieldset brnQuestionnaireItem name="answer" required>
					<legend brnQuestionnaireTitle>Choose one</legend>
					${choiceTemplate('answer', 'answer', 'Answer')}
				</fieldset>
			</form>
		`);

		await clickOn(byTestId('answer'));

		expect(choiceInput('answer').checked).toBe(true);
		expect(new FormData(form()).get('answer')).toBe('answer');
	});

	it('registers a ChoiceInput whenever its composed input mounts [qst-55]', async () => {
		await renderQuestionnaire(
			`
			<form brnQuestionnaire data-testid="root" defaultItem="answer" shortcuts="letters">
				<fieldset brnQuestionnaireItem data-testid="answer" name="answer" required>
					<legend brnQuestionnaireTitle>Answer</legend>
					<label brnQuestionnaireChoice data-testid="conditional-choice" value="conditional">
						@if (showInput) {
							<input brnQuestionnaireChoiceInput data-testid="conditional-input" />
						}
						<span brnQuestionnaireChoiceLabel>Conditional</span>
						<span brnQuestionnaireChoiceShortcut></span>
					</label>
				</fieldset>
				<button type="button" data-testid="toggle-input" (click)="showInput = !showInput">Toggle input</button>
			</form>
		`,
			{ showInput: false },
		);
		const answer = byTestId('answer');
		const choice = byTestId('conditional-choice');
		const toggle = byTestId('toggle-input');

		expect(answer.getAttribute('data-status')).toBe('unanswered');
		expect(choice.hasAttribute('data-shortcut')).toBe(false);

		await clickOn(toggle);
		const firstInput = input('conditional-input');

		expect(choice.getAttribute('data-shortcut')).toBe('A');

		await clickOn(firstInput);

		expect(answer.getAttribute('data-status')).toBe('answered');

		await clickOn(toggle);

		expect(answer.getAttribute('data-status')).toBe('unanswered');

		await clickOn(toggle);
		const secondInput = input('conditional-input');

		expect(secondInput).not.toBe(firstInput);
		expect(secondInput.checked).toBe(true);
		expect(answer.getAttribute('data-status')).toBe('answered');
	});

	it('preserves a compatible selection when multiple changes [qst-56]', async () => {
		await renderQuestionnaire(
			`
			<form brnQuestionnaire data-testid="root" defaultItem="signals">
				<fieldset brnQuestionnaireItem data-testid="signals" [multiple]="multiple" name="signals" required>
					<legend brnQuestionnaireTitle>Signals</legend>
					${choiceTemplate('first-signal', 'first', 'First')}
					${choiceTemplate('second-signal', 'second', 'Second')}
				</fieldset>
				<button type="button" data-testid="toggle-multiple" (click)="multiple = !multiple">Toggle multiple</button>
			</form>
		`,
			{ multiple: true },
		);

		await userEvent.click(choiceInput('first-signal'));
		await clickOn(choiceInput('second-signal'));

		expect(new FormData(form()).getAll('signals')).toEqual(['first', 'second']);

		await clickOn(byTestId('toggle-multiple'));

		expect(choiceInput('first-signal').type).toBe('radio');
		expect(choiceInput('first-signal').checked).toBe(true);
		expect(choiceInput('second-signal').checked).toBe(false);
		expect(new FormData(form()).getAll('signals')).toEqual(['first']);
		expect(byTestId('signals').getAttribute('data-status')).toBe('answered');

		await clickOn(byTestId('toggle-multiple'));

		expect(choiceInput('first-signal').type).toBe('checkbox');
		expect(choiceInput('first-signal').checked).toBe(true);
		expect(choiceInput('second-signal').checked).toBe(false);
	});

	it('renders a custom title and labels its item [qst-57]', async () => {
		await renderQuestionnaire(`
			<form brnQuestionnaire defaultItem="answer">
				<fieldset brnQuestionnaireItem aria-labelledby="answer-title" name="answer">
					<h2 brnQuestionnaireTitle id="answer-title" data-testid="answer-title">Choose one</h2>
					${choiceTemplate('answer', 'answer', 'Answer')}
				</fieldset>
			</form>
		`);
		const title = byTestId('answer-title');

		expect(title.tagName).toBe('H2');
		expect(title.textContent).toBe('Choose one');
		expect(document.querySelector('fieldset')?.getAttribute('aria-labelledby')).toBe('answer-title');
	});

	it('preserves native radio and checkbox keyboard behavior [qst-58]', async () => {
		await renderQuestionnaire(`
			<form brnQuestionnaire data-testid="root" defaultItem="single">
				<fieldset brnQuestionnaireItem name="single" required>
					<legend brnQuestionnaireTitle>Choose one</legend>
					${choiceTemplate('alpha', 'alpha', 'Alpha')}
					${choiceTemplate('beta', 'beta', 'Beta')}
					<input brnQuestionnaireInput data-testid="other" aria-label="Other answer" />
				</fieldset>
				<fieldset brnQuestionnaireItem multiple name="multiple" required>
					<legend brnQuestionnaireTitle>Choose several</legend>
					${choiceTemplate('gamma', 'gamma', 'Gamma')}
					${choiceTemplate('delta', 'delta', 'Delta')}
				</fieldset>
				<button brnQuestionnaireNext data-testid="next">Next</button>
			</form>
		`);
		const alpha = choiceInput('alpha');
		const beta = choiceInput('beta');
		const other = input('other');

		alpha.focus();
		await press('{ArrowRight}');

		expect(alpha.checked).toBe(false);
		expect(beta.checked).toBe(true);
		expect(new FormData(form()).get('single')).toBe('beta');
		expect(form().querySelector('[data-active]')?.textContent).toContain('Choose one');

		await press('{ArrowDown}');

		expect(document.activeElement).toBe(other);
		expect(beta.checked).toBe(true);

		await press('{ArrowUp}');

		expect(document.activeElement).toBe(beta);
		expect(beta.checked).toBe(true);

		await press('{ArrowDown}');
		await press('{ArrowDown}');

		expect(document.activeElement).toBe(alpha);
		expect(alpha.checked).toBe(true);
		expect(other.id).not.toBe('');
		expect(other.hasAttribute('name')).toBe(false);

		await userEvent.type(other, 'Draft');
		await press('{ArrowUp}{ArrowDown}');

		expect(document.activeElement).toBe(other);

		await clickOn(byTestId('next'));
		const gamma = choiceInput('gamma');
		const delta = choiceInput('delta');

		gamma.focus();
		await press(' ');

		expect(gamma.checked).toBe(true);
		expect(new FormData(form()).getAll('multiple')).toEqual(['gamma']);

		await press('{ArrowDown}');

		expect(document.activeElement).toBe(delta);
		expect(delta.checked).toBe(false);

		await press(' ');

		expect(new FormData(form()).getAll('multiple')).toEqual(['gamma', 'delta']);
	});

	it('moves between items with contextual horizontal arrows [qst-59]', async () => {
		await renderQuestionnaire(`
			<form brnQuestionnaire data-testid="root" defaultItem="first">
				<fieldset brnQuestionnaireItem data-testid="first" name="first" required>
					<legend brnQuestionnaireTitle>First question</legend>
					${choiceTemplate('first-answer', 'first-answer', 'First answer')}
				</fieldset>
				<fieldset brnQuestionnaireItem data-testid="second" name="second" required>
					<legend brnQuestionnaireTitle>Second question</legend>
					<input brnQuestionnaireInput data-testid="second-answer" aria-label="Second answer" />
				</fieldset>
				<button brnQuestionnairePrevious>Previous</button>
				<button brnQuestionnaireNext>Next</button>
			</form>
		`);
		const first = byTestId('first');
		const second = byTestId('second');

		first.focus();
		await press('{ArrowRight}');

		expect(first.hasAttribute('data-active')).toBe(true);

		await userEvent.click(choiceInput('first-answer'));
		first.focus();
		await press('{ArrowRight}');

		expect(second.hasAttribute('data-active')).toBe(true);
		expect(document.activeElement).toBe(second);

		const secondAnswer = input('second-answer');
		await press('{ArrowDown}');

		expect(document.activeElement).toBe(secondAnswer);

		await userEvent.type(secondAnswer, 'Draft');
		await press('{ArrowLeft}');

		expect(second.hasAttribute('data-active')).toBe(true);

		second.focus();
		await press('{ArrowLeft}');

		expect(first.hasAttribute('data-active')).toBe(true);
		expect(document.activeElement).toBe(first);
	});

	it('keeps native arrow behavior for number inputs [qst-60]', async () => {
		await renderQuestionnaire(`
			<form brnQuestionnaire data-testid="root" defaultItem="rounds">
				<fieldset brnQuestionnaireItem name="rounds" required>
					<legend brnQuestionnaireTitle>Review rounds</legend>
					${choiceTemplate('unlimited', 'unlimited', 'No limit')}
					<input brnQuestionnaireInput data-testid="round-count" aria-label="Round count" min="1" type="number" />
				</fieldset>
			</form>
		`);
		const roundCount = input('round-count');

		await userEvent.click(roundCount);
		await press('{ArrowUp}');

		expect(document.activeElement).toBe(roundCount);
	});

	it('does not count disabled controls as answers [qst-61]', async () => {
		await renderQuestionnaire(
			`
			<form brnQuestionnaire data-testid="root" defaultItem="answers">
				<fieldset brnQuestionnaireItem data-testid="answers" multiple required name="answers">
					<legend brnQuestionnaireTitle>Choose answers</legend>
					${choiceTemplate('fixed', 'fixed', 'Fixed', 'defaultChecked [disabled]="disabled"')}
					<input brnQuestionnaireInput data-testid="custom" aria-label="Custom answer" defaultValue="Custom" [disabled]="disabled" />
					<p brnQuestionnaireError data-testid="error"></p>
				</fieldset>
				<button brnQuestionnaireSubmit data-testid="submit">Submit</button>
				<button type="button" data-testid="toggle" (click)="disabled = !disabled">Toggle answers</button>
			</form>
		`,
			{ disabled: false },
		);
		const answers = byTestId('answers');
		const submit = byTestId<HTMLButtonElement>('submit');

		expect(answers.getAttribute('data-status')).toBe('answered');
		expect(new FormData(form()).getAll('answers')).toEqual(['fixed', 'Custom']);
		expect(submit.disabled).toBe(false);

		await clickOn(byTestId('toggle'));

		expect(answers.getAttribute('data-status')).toBe('unanswered');
		expect(new FormData(form()).getAll('answers')).toEqual([]);
		expect(submit.disabled).toBe(false);

		await clickOn(submit);

		expect(byTestId('error').hidden).toBe(false);
		expect(document.activeElement).toBe(answers);

		await clickOn(byTestId('toggle'));

		expect(answers.getAttribute('data-status')).toBe('answered');
		expect(new FormData(form()).getAll('answers')).toEqual(['fixed', 'Custom']);
		expect(submit.disabled).toBe(false);
		expect(byTestId('error').hidden).toBe(true);
	});

	it('uses definition order for shortcut activation [qst-63]', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		await renderQuestionnaire(
			`
			<form brnQuestionnaire data-testid="root" defaultItem="answer" [items]="items" shortcuts="letters">
				<fieldset brnQuestionnaireItem data-testid="answer" name="answer">
					<legend brnQuestionnaireTitle>Choose one</legend>
					${choiceTemplate('first', 'first', 'First')}
					${choiceTemplate('second', 'second', 'Second')}
				</fieldset>
			</form>
		`,
			{ items: [{ choices: [{ value: 'second' }, { value: 'first' }], name: 'answer' }] },
		);

		expect(byTestId('first').dataset['shortcut']).toBe('B');
		expect(byTestId('second').dataset['shortcut']).toBe('A');

		byTestId('answer').focus();
		await press('a');

		expect(choiceInput('second').checked).toBe(true);
		expect(choiceInput('first').checked).toBe(false);
		expect(warn).toHaveBeenCalledWith(expect.stringContaining(definitionWarning));
		warn.mockRestore();
	});

	it('keeps vertical answer navigation in DOM order with definitions [qst-64]', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		await renderQuestionnaire(
			`
			<form brnQuestionnaire data-testid="root" [items]="items" shortcuts="letters">
				<fieldset brnQuestionnaireItem data-testid="answer" name="answer">
					<legend brnQuestionnaireTitle>Choose one</legend>
					${choiceTemplate('first', 'first', 'First')}
					<input brnQuestionnaireInput data-testid="other" aria-label="Other answer" />
					${choiceTemplate('second', 'second', 'Second')}
				</fieldset>
			</form>
		`,
			{ items: [{ choices: [{ value: 'second' }, { value: 'first' }], name: 'answer' }] },
		);

		choiceInput('first').focus();
		await press('{ArrowDown}');

		expect(document.activeElement).toBe(input('other'));
		expect(choiceInput('first').checked).toBe(false);

		await press('{ArrowDown}');

		expect(document.activeElement).toBe(choiceInput('second'));
		expect(choiceInput('second').checked).toBe(true);
		expect(warn).toHaveBeenCalledWith(expect.stringContaining(definitionWarning));
		warn.mockRestore();
	});
});
