import {
	byTestId,
	choiceInput,
	choiceTemplate,
	choose,
	click,
	itemTemplate,
	keydown,
	renderQuestionnaire,
	settle,
	type,
} from './brn-questionnaire-testing.test';

const item = (name: string) => byTestId<HTMLFieldSetElement>(name);
const form = () => byTestId<HTMLFormElement>('root');
const freeform = (name: string) => byTestId<HTMLInputElement>(name);

async function submit(): Promise<void> {
	form().dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
	await settle();
}

describe('BrnQuestionnaire (shadcn answers)', () => {
	it('omits disabled answers from shortcuts, navigation, and validation focus [qst-17]', async () => {
		await renderQuestionnaire(`
			<form brnQuestionnaire data-testid="root" defaultItem="approval" shortcuts="letters">
				<fieldset brnQuestionnaireItem data-testid="approval" name="approval" required>
					<legend brnQuestionnaireTitle>Choose approval</legend>
					${choiceTemplate('automatic', 'automatic', 'Automatic', 'disabled')}
					${choiceTemplate('review', 'review', 'Review')}
					<input brnQuestionnaireInput data-testid="approval-input" aria-label="Another approval" />
					<p brnQuestionnaireError data-testid="approval-error"></p>
				</fieldset>
			</form>
		`);

		expect(byTestId('automatic').hasAttribute('data-shortcut')).toBe(false);
		expect(byTestId('review').dataset['shortcut']).toBe('A');
		expect(freeform('approval-input').hasAttribute('data-shortcut')).toBe(false);

		item('approval').focus();
		await keydown(item('approval'), 'ArrowDown');
		expect(document.activeElement).toBe(choiceInput('review'));
		expect(choiceInput('review').checked).toBe(true);

		form().reset();
		await settle();
		await submit();
		expect(byTestId('approval-error').hidden).toBe(false);
		expect(document.activeElement).toBe(choiceInput('review'));
	});

	it('counts only enabled answers in item status and validation [qst-18]', async () => {
		const statuses: string[] = [];
		const view = await renderQuestionnaire(
			`
			<form brnQuestionnaire data-testid="root" defaultItem="answers" (submit)="submitted($event)">
				<fieldset brnQuestionnaireItem data-testid="answers" multiple required name="answers" (statusChange)="status($event)">
					<legend brnQuestionnaireTitle>Choose answers</legend>
					${choiceTemplate('fixed-answer', 'fixed', 'Fixed', 'defaultChecked [disabled]="disabled"')}
					<input brnQuestionnaireInput data-testid="custom-answer" aria-label="Custom answer" defaultValue="Custom" [disabled]="disabled" />
					<p brnQuestionnaireError data-testid="answers-error"></p>
				</fieldset>
				<button brnQuestionnaireSubmit data-testid="submit">Submit</button>
			</form>
		`,
			{ disabled: false, status: (value: string) => statuses.push(value) },
		);
		const rerender = async (disabled: boolean) => {
			Object.assign(view.fixture.componentInstance, { disabled });
			view.fixture.changeDetectorRef.markForCheck();
			view.detectChanges();
			await settle();
		};

		expect(item('answers').dataset['status']).toBe('answered');
		expect(new FormData(form()).getAll('answers')).toEqual(['fixed', 'Custom']);
		expect(byTestId<HTMLButtonElement>('submit').disabled).toBe(false);

		await rerender(true);
		expect(choiceInput('fixed-answer').checked).toBe(true);
		expect(freeform('custom-answer').value).toBe('Custom');
		expect(item('answers').dataset['status']).toBe('unanswered');
		expect(new FormData(form()).getAll('answers')).toEqual([]);
		expect(byTestId<HTMLButtonElement>('submit').disabled).toBe(false);
		expect(statuses.at(-1)).toBe('unanswered');

		await submit();
		expect(byTestId('answers-error').hidden).toBe(false);
		expect(document.activeElement).toBe(item('answers'));

		await rerender(false);
		expect(item('answers').dataset['status']).toBe('answered');
		expect(new FormData(form()).getAll('answers')).toEqual(['fixed', 'Custom']);
		expect(byTestId('answers-error').hidden).toBe(true);
		expect(statuses.at(-1)).toBe('answered');
	});

	it('treats Input as a freeform answer without selecting it on focus [qst-24]', async () => {
		await renderQuestionnaire();
		const input = freeform('scope-input');
		input.focus();
		await settle();
		expect(item('scope').dataset['status']).toBe('unanswered');
		expect(input.hasAttribute('name')).toBe(false);
		expect(input.hasAttribute('data-empty')).toBe(true);

		await type(input, 'A different direction');
		expect(item('scope').dataset['status']).toBe('answered');
		expect(input.name).toBe('scope');
		expect(input.hasAttribute('data-filled')).toBe(true);
		expect(byTestId('scope-delegation').hasAttribute('data-unchecked')).toBe(true);

		await choose('scope-questions');
		expect(input.value).toBe('A different direction');
		expect(input.hasAttribute('name')).toBe(false);
		expect(input.hasAttribute('data-filled')).toBe(true);
		expect(byTestId('scope-questions').hasAttribute('data-checked')).toBe(true);

		await type(input, 'A revised direction');
		expect(input.name).toBe('scope');
		expect(choiceInput('scope-questions').checked).toBe(false);
		expect(new FormData(form()).get('scope')).toBe('A revised direction');
	});

	it('does not require fixed radios when an Input can answer the item [qst-29]', async () => {
		await renderQuestionnaire(`
			<form brnQuestionnaire data-testid="root" defaultItem="answer" [noValidate]="false">
				<fieldset brnQuestionnaireItem data-testid="answer" required name="answer">
					<legend brnQuestionnaireTitle>Answer</legend>
					${choiceTemplate('fixed', 'fixed', 'Fixed')}
					<input brnQuestionnaireInput data-testid="answer-input" aria-label="Another answer" />
				</fieldset>
				<button brnQuestionnaireSubmit data-testid="submit">Submit</button>
			</form>
		`);
		expect(choiceInput('fixed').required).toBe(false);
		await type(freeform('answer-input'), 'Freeform');
		expect(form().checkValidity()).toBe(true);
		expect(new FormData(form()).get('answer')).toBe('Freeform');
	});

	it('submits after skipping the final optional item [qst-34]', async () => {
		const statuses: string[] = [];
		const submissions: Event[] = [];
		await renderQuestionnaire(
			`
			<form brnQuestionnaire data-testid="root" defaultItem="timing" (submit)="submitted($event)">
				${itemTemplate('timing', '(statusChange)="status($event)"')}
				<button brnQuestionnaireSkip data-testid="skip">Skip</button>
				<button brnQuestionnaireSubmit data-testid="submit">Submit</button>
			</form>
		`,
			{
				status: (value: string) => statuses.push(value),
				submitted: (event: Event) => {
					event.preventDefault();
					submissions.push(event);
				},
			},
		);
		expect(byTestId('skip').hidden).toBe(false);
		expect(byTestId<HTMLButtonElement>('submit').disabled).toBe(false);
		await click(byTestId('skip'));
		await settle();
		expect(item('timing').dataset['status']).toBe('skipped');
		expect(statuses).toContain('skipped');
		expect(submissions).toHaveLength(1);
	});
});
