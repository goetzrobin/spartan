import { userEvent } from 'vitest/browser';
import { byTestId, choiceInput, choiceTemplate, renderQuestionnaire, settle } from './brn-questionnaire-testing.test';

const input = (testId: string) => byTestId<HTMLInputElement>(testId);
const formData = (testId = 'root') => new FormData(byTestId<HTMLFormElement>(testId));

async function clickOn(target: HTMLElement): Promise<void> {
	await userEvent.click(target);
	await settle();
}

async function press(keys: string): Promise<void> {
	await userEvent.keyboard(keys);
	await settle();
}

function keydown(target: HTMLElement, options: KeyboardEventInit): void {
	target.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Enter', ...options }));
}

function counted(): { readonly count: { value: number }; readonly submitted: (event: Event) => void } {
	const count = { value: 0 };
	return {
		count,
		submitted: (event: Event) => {
			event.preventDefault();
			count.value += 1;
		},
	};
}

describe('BrnQuestionnaire (shadcn browser forms)', () => {
	it('validates, advances, and submits with Command or Control plus Enter [qst-65]', async () => {
		const { count, submitted } = counted();
		await renderQuestionnaire(
			`
			<form brnQuestionnaire data-testid="root" defaultItem="first" (submit)="submitted($event)">
				<fieldset brnQuestionnaireItem data-testid="first" name="first" required>
					<legend brnQuestionnaireTitle>Choose one</legend>
					${choiceTemplate('first-answer', 'first-answer', 'First answer')}
					<input brnQuestionnaireInput data-testid="first-input" aria-label="Other first answer" />
					<p brnQuestionnaireError data-testid="first-error"></p>
				</fieldset>
				<fieldset brnQuestionnaireItem data-testid="second" name="second" required>
					<legend brnQuestionnaireTitle>Choose another</legend>
					${choiceTemplate('second-answer', 'second-answer', 'Second answer')}
				</fieldset>
				<button brnQuestionnaireNext>Next</button>
				<button brnQuestionnaireSubmit>Submit</button>
			</form>
		`,
			{ submitted },
		);
		const firstInput = input('first-input');

		firstInput.focus();
		keydown(firstInput, { metaKey: true });
		await settle();

		expect(byTestId('first').hidden).toBe(false);
		expect(byTestId('first-error').hidden).toBe(false);
		expect(document.activeElement).toBe(choiceInput('first-answer'));

		await userEvent.click(choiceInput('first-answer'));
		firstInput.focus();
		keydown(firstInput, { metaKey: true });
		await settle();
		const second = byTestId('second');

		expect(second.hidden).toBe(false);
		expect(document.activeElement).toBe(second);

		await userEvent.click(choiceInput('second-answer'));
		keydown(second, { ctrlKey: true });
		await settle();

		expect(count.value).toBe(1);
	});

	it('toggles multiple answers with scoped shortcuts [qst-66]', async () => {
		await renderQuestionnaire(`
			<form brnQuestionnaire data-testid="root" defaultItem="answers" shortcuts="numbers">
				<fieldset brnQuestionnaireItem multiple name="answers" required>
					<legend brnQuestionnaireTitle>Choose several</legend>
					${choiceTemplate('alpha', 'alpha', 'Alpha')}
					${choiceTemplate('beta', 'beta', 'Beta')}
				</fieldset>
			</form>
		`);
		const alpha = choiceInput('alpha');
		const beta = choiceInput('beta');

		alpha.focus();
		await press('2');

		expect(document.activeElement).toBe(beta);
		expect(beta.checked).toBe(true);
		expect(formData().getAll('answers')).toEqual(['beta']);

		await press('2');

		expect(beta.checked).toBe(false);
		expect(formData().getAll('answers')).toEqual([]);

		await press('1');

		expect(document.activeElement).toBe(alpha);
		expect(alpha.checked).toBe(true);
		expect(formData().getAll('answers')).toEqual(['alpha']);
	});

	it('does not implicitly submit from an unselected answer [qst-67]', async () => {
		const { count, submitted } = counted();
		await renderQuestionnaire(
			`
			<form brnQuestionnaire data-testid="root" defaultItem="answer" (submit)="submitted($event)">
				<fieldset brnQuestionnaireItem name="answer" required>
					<legend brnQuestionnaireTitle>Choose one</legend>
					${choiceTemplate('alpha', 'alpha', 'Alpha')}
					${choiceTemplate('beta', 'beta', 'Beta')}
					<input brnQuestionnaireInput data-testid="other" aria-label="Other answer" />
				</fieldset>
				<button brnQuestionnaireSubmit>Submit</button>
			</form>
		`,
			{ submitted },
		);
		const alpha = choiceInput('alpha');
		const other = input('other');

		await userEvent.click(alpha);
		choiceInput('beta').focus();
		await press('{Enter}');

		expect(count.value).toBe(0);

		await userEvent.type(other, 'Preserved draft');
		await userEvent.click(alpha);
		other.focus();
		await press('{Enter}');

		expect(count.value).toBe(0);

		alpha.focus();
		await press('{Enter}');

		expect(count.value).toBe(1);
	});

	it('keeps controlled, skipped, and native form state aligned [qst-68]', async () => {
		await renderQuestionnaire(
			`
			<form brnQuestionnaire data-testid="controlled-root">
				<fieldset brnQuestionnaireItem data-testid="controlled-item" required name="controlled">
					<legend brnQuestionnaireTitle>Controlled answer</legend>
					<input brnQuestionnaireInput data-testid="controlled-input" aria-label="Controlled answer" [value]="controlledValue" />
				</fieldset>
				<button brnQuestionnaireSubmit data-testid="controlled-submit">Submit</button>
			</form>
			<form brnQuestionnaire data-testid="skip-root" (submit)="skippedSubmit($event)">
				<fieldset brnQuestionnaireItem data-testid="skip-item" name="skipped">
					<legend brnQuestionnaireTitle>Skippable answer</legend>
					${choiceTemplate('controlled-choice', 'kept', 'Kept', 'checked (checkedChange)="ignore()"')}
				</fieldset>
				<button brnQuestionnaireSkip data-testid="skip">Skip</button>
				<button brnQuestionnaireSubmit>Submit</button>
			</form>
			<output data-testid="skipped-value">{{ skippedValue === null ? 'empty' : skippedValue }}</output>
		`,
			{
				controlledValue: '',
				skippedValue: '',
				ignore: () => undefined,
				skippedSubmit(this: { skippedValue: string | null }, event: SubmitEvent) {
					event.preventDefault();
					const form = event.currentTarget instanceof HTMLFormElement ? event.currentTarget : null;
					this.skippedValue = form === null ? null : (new FormData(form).get('skipped')?.toString() ?? null);
				},
			},
		);
		const controlledInput = input('controlled-input');

		await userEvent.type(controlledInput, 'Rejected');
		await settle();

		expect(controlledInput.value).toBe('');
		expect(byTestId('controlled-item').getAttribute('data-status')).toBe('unanswered');
		expect(byTestId<HTMLButtonElement>('controlled-submit').disabled).toBe(false);

		await clickOn(byTestId('skip'));
		const controlledChoice = choiceInput('controlled-choice');

		expect(controlledChoice.checked).toBe(false);
		expect(controlledChoice.id).not.toBe('');
		expect(controlledChoice.hasAttribute('name')).toBe(false);
		expect(byTestId('skip-item').getAttribute('data-status')).toBe('skipped');
		expect(byTestId('skipped-value').textContent).toBe('empty');
	});

	it('returns to and blocks an externally invalid item [qst-69]', async () => {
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
				submitted(this: { active: string; firstInvalid: boolean }, event: Event) {
					event.preventDefault();
					this.firstInvalid = true;
					this.active = 'first';
				},
			},
		);

		await userEvent.click(choiceInput('first-choice'));
		await userEvent.click(byTestId('next'));
		await userEvent.click(choiceInput('second-choice'));
		await clickOn(byTestId('submit'));
		const first = byTestId('first');
		const firstError = byTestId('first-error');

		expect(first.hidden).toBe(false);
		expect(first.getAttribute('data-status')).toBe('answered');
		expect(first.getAttribute('aria-invalid')).toBe('true');
		expect(first.getAttribute('aria-describedby')).toContain('first-error');
		expect(choiceInput('first-choice').getAttribute('aria-invalid')).toBe('true');
		expect(firstError.hidden).toBe(false);
		expect(firstError.getAttribute('role')).toBe('alert');
		expect(document.activeElement).toBe(first);

		keydown(first, { metaKey: true });
		await settle();

		expect(first.hidden).toBe(false);
		expect(document.activeElement).toBe(choiceInput('first-choice'));

		first.focus();
		await clickOn(byTestId('next'));

		expect(first.hidden).toBe(false);
		expect(document.activeElement).toBe(choiceInput('first-choice'));

		await clickOn(choiceInput('first-alternative'));

		expect(first.hasAttribute('aria-invalid')).toBe(false);
		expect(firstError.hidden).toBe(true);

		await clickOn(byTestId('next'));

		expect(byTestId('second').hidden).toBe(false);
	});

	it('treats an intentional skip as valid for an optional external error [qst-70]', async () => {
		await renderQuestionnaire(`
			<form brnQuestionnaire data-testid="root" defaultItem="optional">
				<fieldset brnQuestionnaireItem data-testid="optional" itemInvalid name="optional">
					<legend brnQuestionnaireTitle>Optional</legend>
					${choiceTemplate('optional-choice', 'answer', 'Answer')}
					<p brnQuestionnaireError data-testid="optional-error">This answer is not valid.</p>
				</fieldset>
				<fieldset brnQuestionnaireItem data-testid="required" name="required" required>
					<legend brnQuestionnaireTitle>Required</legend>
					${choiceTemplate('required-choice', 'required', 'Required answer')}
				</fieldset>
				<button brnQuestionnairePrevious data-testid="previous">Previous</button>
				<button brnQuestionnaireSkip data-testid="skip">Skip</button>
				<button brnQuestionnaireNext data-testid="next">Next</button>
			</form>
		`);
		const optional = byTestId('optional');
		const optionalError = byTestId('optional-error');

		expect(optional.getAttribute('aria-invalid')).toBe('true');

		await clickOn(byTestId('skip'));

		expect(byTestId('required').hasAttribute('data-active')).toBe(true);

		await clickOn(byTestId('previous'));

		expect(optional.getAttribute('data-status')).toBe('skipped');
		expect(optional.hasAttribute('aria-invalid')).toBe(false);
		expect(optionalError.hidden).toBe(true);

		await clickOn(choiceInput('optional-choice'));

		expect(optional.getAttribute('data-status')).toBe('answered');
		expect(optional.getAttribute('aria-invalid')).toBe('true');

		await clickOn(byTestId('next'));

		expect(optional.hasAttribute('data-active')).toBe(true);
		expect(document.activeElement).toBe(choiceInput('optional-choice'));
	});
});
