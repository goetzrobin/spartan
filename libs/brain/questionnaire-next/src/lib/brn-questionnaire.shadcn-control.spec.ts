import {
	byTestId,
	choiceInput,
	choiceTemplate,
	choose,
	click,
	itemTemplate,
	keydown,
	renderQuestionnaire,
	type,
} from './brn-questionnaire-testing.test';

const item = (name: string) => byTestId<HTMLFieldSetElement>(name);
const form = () => byTestId<HTMLFormElement>('root');
const button = (name: string) => byTestId<HTMLButtonElement>(name);
const freeform = (name: string) => byTestId<HTMLInputElement>(name);

interface ControlHost {
	active: string;
	checked: boolean;
	inputValue: string;
	firstInvalid: boolean;
}

function checkedFrom(this: ControlHost, event: Event): void {
	if (event.target instanceof HTMLInputElement) this.checked = event.target.checked;
}

describe('BrnQuestionnaire (shadcn control)', () => {
	it('returns to and blocks an externally invalid item [qst-19]', async () => {
		await renderQuestionnaire(
			`
			<form brnQuestionnaire data-testid="root" [item]="active" (itemChange)="active = $event" (submit)="submitted($event)">
				<fieldset brnQuestionnaireItem data-testid="first" name="first" required [itemInvalid]="firstInvalid">
					<legend brnQuestionnaireTitle>First</legend>
					${choiceTemplate('first-choice', 'first', 'First answer')}
					${choiceTemplate('first-alternative', 'alternative', 'Alternative answer', '(checkedChange)="firstInvalid = false"')}
					<p brnQuestionnaireError data-testid="first-error" id="first-error">Choose the alternative answer.</p>
				</fieldset>
				<fieldset brnQuestionnaireItem data-testid="second" name="second" required>
					<legend brnQuestionnaireTitle>Second</legend>
					${choiceTemplate('second-choice', 'second', 'Second answer')}
				</fieldset>
				<button brnQuestionnaireNext data-testid="next">Next</button>
				<button brnQuestionnaireSubmit data-testid="submit">Submit</button>
			</form>
		`,
			{
				active: 'first',
				firstInvalid: false,
				submitted(this: ControlHost, event: Event) {
					event.preventDefault();
					this.firstInvalid = true;
					this.active = 'first';
				},
			},
		);

		await choose('first-choice');
		await click(button('next'));
		await choose('second-choice');
		await click(button('submit'));

		expect(item('first').hasAttribute('data-active')).toBe(true);
		expect(item('first').dataset['status']).toBe('answered');
		expect(item('first').getAttribute('aria-invalid')).toBe('true');
		expect(item('first').getAttribute('aria-describedby')).toContain('first-error');
		expect(choiceInput('first-choice').getAttribute('aria-invalid')).toBe('true');
		expect(byTestId('first-error').hidden).toBe(false);
		expect(byTestId('first-error').getAttribute('role')).toBe('alert');
		expect(document.activeElement).toBe(item('first'));

		await keydown(item('first'), 'Enter', { metaKey: true });

		expect(item('first').hasAttribute('data-active')).toBe(true);
		expect(document.activeElement).toBe(choiceInput('first-choice'));

		item('first').focus();
		await click(button('next'));

		expect(item('first').hasAttribute('data-active')).toBe(true);
		expect(document.activeElement).toBe(choiceInput('first-choice'));

		await choose('first-alternative');

		expect(item('first').hasAttribute('aria-invalid')).toBe(false);
		expect(byTestId('first-error').hidden).toBe(true);

		await click(button('next'));

		expect(item('second').hasAttribute('data-active')).toBe(true);
	});

	it('supports controlled active-item navigation [qst-23]', async () => {
		const changes: string[] = [];
		await renderQuestionnaire(
			`
			<form brnQuestionnaire data-testid="root" [item]="active" (itemChange)="itemChanged($event); active = $event">
				${itemTemplate('first', 'required')}
				${itemTemplate('second', 'required')}
				<button brnQuestionnairePrevious data-testid="previous">Previous</button>
				<button brnQuestionnaireNext data-testid="next">Next</button>
			</form>
		`,
			{ active: 'first', itemChanged: (name: string) => changes.push(name) },
		);

		await choose('first-choice');
		await click(button('next'));

		expect(item('second').hasAttribute('data-active')).toBe(true);
		expect(changes.at(-1)).toBe('second');

		await click(button('previous'));

		expect(item('first').hasAttribute('data-active')).toBe(true);
		expect(changes.at(-1)).toBe('first');
	});

	it('supports controlled fixed and freeform answers [qst-25]', async () => {
		await renderQuestionnaire(
			`
			<form brnQuestionnaire data-testid="root" defaultItem="answers">
				<fieldset brnQuestionnaireItem data-testid="answers" multiple required name="answers">
					<legend brnQuestionnaireTitle>Answers</legend>
					${choiceTemplate('controlled-choice', 'fixed', 'Fixed', '[checked]="checked" (checkedChange)="checkedFrom($event)"')}
					<input brnQuestionnaireInput data-testid="controlled-input" aria-label="Custom answer"
						[value]="inputValue" (input)="inputValue = input.value" #input />
				</fieldset>
			</form>
		`,
			{ checked: false, inputValue: '', checkedFrom },
		);

		expect(item('answers').dataset['status']).toBe('unanswered');

		await choose('controlled-choice');

		expect(new FormData(form()).getAll('answers')).toEqual(['fixed']);

		await type(freeform('controlled-input'), 'Custom');

		expect(new FormData(form()).getAll('answers')).toEqual(['fixed', 'Custom']);

		await choose('controlled-choice');
		await type(freeform('controlled-input'), '');

		expect(item('answers').dataset['status']).toBe('unanswered');
		expect(new FormData(form()).getAll('answers')).toEqual([]);
	});

	it('keeps a coordinated controlled Choice and Input mutually exclusive [qst-26]', async () => {
		await renderQuestionnaire(
			`
			<form brnQuestionnaire data-testid="root" defaultItem="answer">
				<fieldset brnQuestionnaireItem data-testid="answer" required name="answer">
					<legend brnQuestionnaireTitle>Answer</legend>
					${choiceTemplate('controlled-choice', 'fixed', 'Fixed', '[checked]="checked" (checkedChange)="checkedFrom($event)"')}
					<input brnQuestionnaireInput data-testid="controlled-input" aria-label="Custom answer"
						[value]="inputValue" (input)="typed(input.value)" #input />
				</fieldset>
			</form>
		`,
			{
				checked: false,
				inputValue: '',
				checkedFrom,
				typed(this: ControlHost, value: string) {
					this.inputValue = value;
					if (value.trim().length > 0) this.checked = false;
				},
			},
		);

		await choose('controlled-choice');

		expect(item('answer').dataset['status']).toBe('answered');
		expect(byTestId('controlled-choice').hasAttribute('data-checked')).toBe(true);
		expect(choiceInput('controlled-choice').checked).toBe(true);
		expect(choiceInput('controlled-choice').name).toBe('answer');
		expect(freeform('controlled-input').hasAttribute('name')).toBe(false);
		expect(new FormData(form()).getAll('answer')).toEqual(['fixed']);

		await type(freeform('controlled-input'), 'Custom');

		expect(item('answer').dataset['status']).toBe('answered');
		expect(byTestId('controlled-choice').hasAttribute('data-unchecked')).toBe(true);
		expect(choiceInput('controlled-choice').checked).toBe(false);
		expect(freeform('controlled-input').name).toBe('answer');
		expect(new FormData(form()).getAll('answer')).toEqual(['Custom']);

		await choose('controlled-choice');

		expect(item('answer').dataset['status']).toBe('answered');
		expect(byTestId('controlled-choice').hasAttribute('data-checked')).toBe(true);
		expect(choiceInput('controlled-choice').checked).toBe(true);
		expect(choiceInput('controlled-choice').name).toBe('answer');
		expect(freeform('controlled-input').value).toBe('Custom');
		expect(freeform('controlled-input').hasAttribute('name')).toBe(false);
		expect(new FormData(form()).getAll('answer')).toEqual(['fixed']);
	});

	it('does not infer a controlled Input answer from a rejected edit [qst-27]', async () => {
		const changes: Event[] = [];
		await renderQuestionnaire(
			`
			<form brnQuestionnaire data-testid="root" defaultItem="answer">
				<fieldset brnQuestionnaireItem data-testid="answer" required name="answer">
					<legend brnQuestionnaireTitle>Answer</legend>
					<input brnQuestionnaireInput data-testid="answer-input" aria-label="Answer" value="" (input)="changed($event)" />
				</fieldset>
				<button brnQuestionnaireSubmit data-testid="submit">Submit</button>
			</form>
		`,
			{ changed: (event: Event) => changes.push(event) },
		);

		await type(freeform('answer-input'), 'Rejected');

		expect(changes).toHaveLength(1);
		expect(freeform('answer-input').value).toBe('');
		expect(freeform('answer-input').hasAttribute('name')).toBe(false);
		expect(item('answer').dataset['status']).toBe('unanswered');
		expect(button('submit').disabled).toBe(false);
	});

	it('clears controlled choices when an item is intentionally skipped [qst-28]', async () => {
		const statuses: string[] = [];
		const submissions: Event[] = [];
		await renderQuestionnaire(
			`
			<form brnQuestionnaire data-testid="root" defaultItem="answer" (submit)="submitted($event)">
				<fieldset brnQuestionnaireItem data-testid="answer" name="answer" (statusChange)="status($event)">
					<legend brnQuestionnaireTitle>Answer</legend>
					${choiceTemplate('controlled-answer', 'controlled', 'Controlled', 'checked (checkedChange)="ignore()"')}
				</fieldset>
				<button brnQuestionnaireSkip data-testid="skip">Skip</button>
				<button brnQuestionnaireSubmit data-testid="submit">Submit</button>
			</form>
		`,
			{
				status: (value: string) => statuses.push(value),
				ignore: () => undefined,
				submitted: (event: Event) => {
					event.preventDefault();
					submissions.push(event);
				},
			},
		);

		expect(choiceInput('controlled-answer').checked).toBe(true);
		expect(item('answer').dataset['status']).toBe('answered');

		await click(button('skip'));

		expect(choiceInput('controlled-answer').checked).toBe(false);
		expect(choiceInput('controlled-answer').id).not.toBe('');
		expect(choiceInput('controlled-answer').hasAttribute('name')).toBe(false);
		expect(item('answer').dataset['status']).toBe('skipped');
		expect(new FormData(form()).getAll('answer')).toEqual([]);
		expect(statuses.at(-1)).toBe('skipped');
		expect(submissions).toHaveLength(1);
	});
});
