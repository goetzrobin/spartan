import {
	byTestId,
	choiceInput,
	choiceTemplate,
	choose,
	click,
	itemTemplate,
	keydown,
	questionnaireTemplate,
	renderQuestionnaire,
	type,
} from './brn-questionnaire-testing.test';

const item = (name: string) => byTestId<HTMLFieldSetElement>(name);
const form = () => byTestId<HTMLFormElement>('root');
const button = (name: string) => byTestId<HTMLButtonElement>(name);
const freeform = (name: string) => byTestId<HTMLInputElement>(name);

function recordSubmissions(): { readonly submissions: Event[]; readonly submitted: (event: Event) => void } {
	const submissions: Event[] = [];
	return {
		submissions,
		submitted: (event: Event) => {
			event.preventDefault();
			submissions.push(event);
		},
	};
}

async function leavesOverflowUnassigned(count: number, lastShortcut: string, shortcuts: string): Promise<void> {
	await renderQuestionnaire(
		`
		<form brnQuestionnaire data-testid="root" defaultItem="answers" shortcuts="${shortcuts}">
			<fieldset brnQuestionnaireItem data-testid="answers" name="answers">
				<legend brnQuestionnaireTitle>Choose an answer</legend>
				@for (index of indexes; track index) {
					<label brnQuestionnaireChoice [attr.data-testid]="'answer-' + index" [value]="'answer-' + index">
						<input brnQuestionnaireChoiceInput />
						<span brnQuestionnaireChoiceLabel>Answer {{ index + 1 }}</span>
						<span brnQuestionnaireChoiceShortcut></span>
					</label>
				}
			</fieldset>
		</form>
	`,
		{ indexes: Array.from({ length: count }, (_, index) => index) },
	);

	expect(byTestId(`answer-${count - 2}`).dataset['shortcut']).toBe(lastShortcut);
	expect(byTestId(`answer-${count - 1}`).hasAttribute('data-shortcut')).toBe(false);
}

describe('BrnQuestionnaire (shadcn shortcuts)', () => {
	it('leaves answers beyond the letters shortcut range unassigned [qst-44]', async () => {
		await leavesOverflowUnassigned(27, 'Z', 'letters');
	});

	it('leaves answers beyond the numbers shortcut range unassigned [qst-45]', async () => {
		await leavesOverflowUnassigned(10, '9', 'numbers');
	});

	it('assigns letter shortcuts to enabled answers in DOM order [qst-46]', async () => {
		const { submissions, submitted } = recordSubmissions();
		await renderQuestionnaire(
			`
			<form brnQuestionnaire data-testid="root" defaultItem="answers" shortcuts="letters" (submit)="submitted($event)">
				<fieldset brnQuestionnaireItem data-testid="answers" required name="answers">
					<legend brnQuestionnaireTitle>Choose an answer</legend>
					<div brnQuestionnaireChoices data-testid="choices">
						${choiceTemplate('disabled-answer', 'disabled', 'Disabled', 'disabled')}
						${choiceTemplate('first-answer', 'first', 'First')}
						${choiceTemplate('second-answer', 'second', 'Second')}
						<input brnQuestionnaireInput data-testid="other-answer" aria-label="Other answer" />
					</div>
				</fieldset>
				<button brnQuestionnaireSubmit data-testid="submit">Submit</button>
			</form>
		`,
			{ submitted },
		);

		expect(form().dataset['shortcuts']).toBe('letters');
		expect(byTestId('choices').dataset['shortcuts']).toBe('letters');
		expect(byTestId('disabled-answer').hasAttribute('data-shortcut')).toBe(false);
		expect(byTestId('first-answer').dataset['shortcut']).toBe('A');
		expect(byTestId('second-answer').dataset['shortcut']).toBe('B');
		expect(freeform('other-answer').hasAttribute('data-shortcut')).toBe(false);
		expect(choiceInput('first-answer').getAttribute('aria-keyshortcuts')).toBe('A');

		await keydown(choiceInput('first-answer'), 'b');

		expect(choiceInput('second-answer').checked).toBe(true);
		expect(document.activeElement).toBe(choiceInput('second-answer'));
		expect(choiceInput('second-answer').getAttribute('aria-keyshortcuts')).toBe('B Enter');
		expect(button('submit').dataset['shortcut']).toBe('Enter');

		await keydown(choiceInput('second-answer'), 'c');

		expect(document.activeElement).toBe(choiceInput('second-answer'));
		expect(item('answers').dataset['status']).toBe('answered');
		expect(choiceInput('second-answer').checked).toBe(true);

		await keydown(freeform('other-answer'), 'a');

		expect(choiceInput('first-answer').checked).toBe(false);
		expect(document.activeElement).toBe(freeform('other-answer'));

		await type(freeform('other-answer'), 'Draft answer');
		await choose('first-answer');
		await keydown(freeform('other-answer'), 'Enter');

		expect(submissions).toHaveLength(0);
		expect(new FormData(form()).get('answers')).toBe('first');
	});

	it('supports number shortcuts and confirms only from a filled answer [qst-47]', async () => {
		const { submissions, submitted } = recordSubmissions();
		await renderQuestionnaire(
			`
			<form brnQuestionnaire data-testid="root" defaultItem="first" shortcuts="numbers" (submit)="submitted($event)">
				${itemTemplate('first', 'required')}
				<fieldset brnQuestionnaireItem data-testid="second" required name="second">
					<legend brnQuestionnaireTitle>Explain</legend>
					<input brnQuestionnaireInput data-testid="second-input" aria-label="Explanation" />
				</fieldset>
				<button brnQuestionnaireNext data-testid="next">Next</button>
				<button brnQuestionnaireSubmit data-testid="submit">Submit</button>
			</form>
		`,
			{ submitted },
		);

		expect(byTestId('first-choice').dataset['shortcut']).toBe('1');

		await keydown(choiceInput('first-choice'), '1');

		expect(choiceInput('first-choice').checked).toBe(true);
		expect(button('next').dataset['shortcut']).toBe('Enter');

		await keydown(choiceInput('first-choice'), 'Enter');

		expect(item('second').hasAttribute('data-active')).toBe(true);
		expect(freeform('second-input').hasAttribute('data-shortcut')).toBe(false);

		await keydown(freeform('second-input'), 'Enter');

		expect(submissions).toHaveLength(0);

		await type(freeform('second-input'), 'Enough detail');
		await keydown(freeform('second-input'), 'Enter');

		expect(submissions).toHaveLength(1);
	});

	it('validates, advances, and submits with Command or Control plus Enter [qst-48]', async () => {
		const { submissions, submitted } = recordSubmissions();
		await renderQuestionnaire(questionnaireTemplate, { submitted });

		await keydown(freeform('scope-input'), 'Enter', { metaKey: true });

		expect(item('scope').hasAttribute('data-active')).toBe(true);
		expect(item('scope').getAttribute('aria-invalid')).toBe('true');
		expect(document.activeElement).toBe(choiceInput('scope-delegation'));

		await choose('scope-questions');
		await keydown(freeform('scope-input'), 'Enter', { metaKey: true });

		expect(item('detail').hasAttribute('data-active')).toBe(true);

		await choose('detail-focused');
		await keydown(item('detail'), 'Enter', { ctrlKey: true });

		expect(submissions).toHaveLength(1);
	});

	it('does not handle modified, repeated, prevented, or composing keys [qst-49]', async () => {
		const { submissions, submitted } = recordSubmissions();
		const keys = { prevent: false };
		await renderQuestionnaire(
			`
			<form brnQuestionnaire data-testid="root" defaultItem="answer" shortcuts="letters" (submit)="submitted($event)">
				<fieldset brnQuestionnaireItem data-testid="answer" required name="answer">
					<legend brnQuestionnaireTitle>Answer</legend>
					${choiceTemplate('answer-choice', 'choice', 'Choice')}
					<input brnQuestionnaireInput data-testid="answer-input" aria-label="Other answer" (keydown)="keyed($event)" />
				</fieldset>
				<button brnQuestionnaireSubmit data-testid="submit">Submit</button>
			</form>
		`,
			{
				submitted,
				keyed: (event: KeyboardEvent) => {
					if (keys.prevent) event.preventDefault();
				},
			},
		);

		await keydown(choiceInput('answer-choice'), 'a', { ctrlKey: true });
		await keydown(choiceInput('answer-choice'), 'a', { repeat: true });

		expect(choiceInput('answer-choice').checked).toBe(false);

		await type(freeform('answer-input'), 'Composing');
		await keydown(freeform('answer-input'), 'Enter', { isComposing: true });
		await keydown(freeform('answer-input'), 'Enter', { metaKey: true, repeat: true });
		await keydown(freeform('answer-input'), 'Enter', { metaKey: true, shiftKey: true });

		expect(submissions).toHaveLength(0);

		keys.prevent = true;
		await keydown(freeform('answer-input'), 'Enter');

		expect(submissions).toHaveLength(0);
	});

	it('registers a ChoiceInput whenever its composed input mounts [qst-51]', async () => {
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

		expect(item('answer').dataset['status']).toBe('unanswered');
		expect(byTestId('conditional-choice').hasAttribute('data-shortcut')).toBe(false);

		await click(button('toggle-input'));
		const firstInput = byTestId<HTMLInputElement>('conditional-input');

		expect(byTestId('conditional-choice').dataset['shortcut']).toBe('A');

		await click(firstInput);

		expect(item('answer').dataset['status']).toBe('answered');

		await click(button('toggle-input'));

		expect(item('answer').dataset['status']).toBe('unanswered');

		await click(button('toggle-input'));
		const secondInput = byTestId<HTMLInputElement>('conditional-input');

		expect(secondInput).not.toBe(firstInput);
		expect(secondInput.checked).toBe(true);
		expect(item('answer').dataset['status']).toBe('answered');
	});

	it('supports render callbacks and emits no primitive data slots [qst-52]', async () => {
		await renderQuestionnaire(`
			<form brnQuestionnaire data-testid="root" defaultItem="only">
				<output brnQuestionnaireProgress #progress="brnQuestionnaireProgress" data-testid="progress">{{ progress.current() }}/{{ progress.total() }}</output>
				${itemTemplate('only', 'required')}
				<button brnQuestionnaireSubmit #submit="brnQuestionnaireSubmit" data-testid="submit"
					[attr.data-render-status]="submit.status()" [disabled]="submit.status() === 'unanswered'"></button>
			</form>
		`);

		expect(byTestId('progress').tagName).toBe('OUTPUT');
		expect(byTestId('progress').textContent).toBe('1/1');
		expect(byTestId('progress').hasAttribute('data-first')).toBe(true);
		expect(byTestId('progress').hasAttribute('data-last')).toBe(true);
		expect(form().querySelector('[data-slot]')).toBeNull();
		expect(item('only').querySelector('legend')?.textContent).toBe('only');
		expect(button('submit').dataset['renderStatus']).toBe('unanswered');
		expect(button('submit').dataset['status']).toBe('unanswered');
		expect(button('submit').disabled).toBe(true);
	});

	it('renders a custom title element [qst-53]', async () => {
		await renderQuestionnaire(`
			<form brnQuestionnaire defaultItem="only">
				<fieldset brnQuestionnaireItem aria-labelledby="only-title" data-testid="only" name="only">
					<h2 brnQuestionnaireTitle id="only-title" data-testid="custom-title">Custom title</h2>
					${choiceTemplate('answer', 'answer', 'Answer')}
				</fieldset>
			</form>
		`);
		const title = byTestId('custom-title');

		expect(title.tagName).toBe('H2');
		expect(title.textContent).toBe('Custom title');
		expect(item('only').getAttribute('aria-labelledby')).toBe('only-title');
	});
});
