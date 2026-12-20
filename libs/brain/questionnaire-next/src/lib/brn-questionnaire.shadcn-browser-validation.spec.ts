import { userEvent } from 'vitest/browser';
import { byTestId, choiceInput, choiceTemplate, renderQuestionnaire, settle } from './brn-questionnaire-testing.test';

const input = (testId: string) => byTestId<HTMLInputElement>(testId);
const formData = (testId = 'root') => new FormData(byTestId<HTMLFormElement>(testId));

async function clickOn(target: HTMLElement): Promise<void> {
	await userEvent.click(target);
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

const twoItems = `
	<fieldset brnQuestionnaireItem data-testid="first" name="first" required>
		<legend brnQuestionnaireTitle>First</legend>
		${choiceTemplate('first-answer', 'first-answer', 'First answer')}
		<p brnQuestionnaireError></p>
	</fieldset>
	<fieldset brnQuestionnaireItem data-testid="second" name="second" required>
		<legend brnQuestionnaireTitle>Second</legend>
		${choiceTemplate('second-answer', 'second-answer', 'Second answer')}
		<p brnQuestionnaireError></p>
	</fieldset>
`;

describe('BrnQuestionnaire (shadcn browser validation)', () => {
	it('allows a freeform answer with native validation enabled [qst-71]', async () => {
		const submitted: (FormDataEntryValue | null)[] = [];
		await renderQuestionnaire(
			`
			<form brnQuestionnaire data-testid="root" defaultItem="answer" [noValidate]="false" (submit)="submitted($event)">
				<fieldset brnQuestionnaireItem name="answer" required>
					<legend brnQuestionnaireTitle>Choose or type</legend>
					${choiceTemplate('fixed', 'fixed', 'Fixed')}
					<input brnQuestionnaireInput data-testid="other" aria-label="Other answer" />
				</fieldset>
				<button brnQuestionnaireSubmit data-testid="submit">Submit</button>
			</form>
		`,
			{
				submitted: (event: Event) => {
					event.preventDefault();
					submitted.push(formData().get('answer'));
				},
			},
		);
		const fixed = choiceInput('fixed');

		expect(fixed.required).toBe(false);

		await userEvent.type(input('other'), 'Freeform');
		await clickOn(byTestId('submit'));

		expect(fixed.validity.valid).toBe(true);
		expect(submitted).toEqual(['Freeform']);
	});

	it('validates selected native controls without validating unselected drafts [qst-72]', async () => {
		const submitted: (FormDataEntryValue | null)[] = [];
		await renderQuestionnaire(
			`
			<form brnQuestionnaire data-testid="root" defaultItem="contact" [noValidate]="false" (submit)="submitted($event)">
				<fieldset brnQuestionnaireItem data-testid="contact" name="contact" required>
					<legend brnQuestionnaireTitle>How should we contact you?</legend>
					${choiceTemplate('fixed-contact', 'fixed', 'Use the saved address')}
					<input brnQuestionnaireInput data-testid="contact-input" aria-label="Another email" type="email" />
				</fieldset>
				<fieldset brnQuestionnaireItem data-testid="confirmation" name="confirmation" required>
					<legend brnQuestionnaireTitle>Confirm</legend>
					${choiceTemplate('confirm', 'confirmed', 'Confirmed')}
				</fieldset>
				<button brnQuestionnaireNext data-testid="next">Next</button>
				<button brnQuestionnaireSubmit data-testid="submit">Submit</button>
			</form>
		`,
			{
				submitted: (event: Event) => {
					event.preventDefault();
					submitted.push(formData().get('contact'));
				},
			},
		);
		const contact = byTestId('contact');
		const email = input('contact-input');

		expect(email.form).toBeNull();

		await userEvent.type(email, 'not-an-email');
		await clickOn(byTestId('next'));

		expect(contact.hasAttribute('data-active')).toBe(true);
		expect(email.validity.valid).toBe(false);
		expect(document.activeElement).toBe(email);

		await clickOn(choiceInput('fixed-contact'));

		expect(email.value).toBe('not-an-email');
		expect(email.hasAttribute('name')).toBe(false);
		expect(email.form).toBeNull();

		await clickOn(byTestId('next'));

		expect(byTestId('confirmation').hasAttribute('data-active')).toBe(true);

		await userEvent.click(choiceInput('confirm'));
		await clickOn(byTestId('submit'));

		expect(submitted).toEqual(['fixed']);
	});

	it('does not confirm a freeform answer while an IME composition is active [qst-73]', async () => {
		const { count, submitted } = counted();
		await renderQuestionnaire(
			`
			<form brnQuestionnaire data-testid="root" defaultItem="detail" shortcuts="numbers" (submit)="submitted($event)">
				<fieldset brnQuestionnaireItem name="detail" required>
					<legend brnQuestionnaireTitle>Add detail</legend>
					<input brnQuestionnaireInput data-testid="detail-input" aria-label="Other detail" />
				</fieldset>
				<button brnQuestionnaireSubmit>Submit</button>
			</form>
		`,
			{ submitted },
		);
		const detailInput = input('detail-input');

		await userEvent.type(detailInput, '入力');
		keydown(detailInput, { isComposing: true });
		await settle();

		expect(count.value).toBe(0);
	});

	it('moves focus on validation and navigation [qst-74]', async () => {
		await renderQuestionnaire(`
			<form brnQuestionnaire data-testid="root" defaultItem="first">
				${twoItems}
				<button brnQuestionnaireNext data-testid="next">Next</button>
				<button brnQuestionnaireSubmit data-testid="submit">Submit</button>
			</form>
		`);

		await clickOn(byTestId('next'));

		expect(document.activeElement).toBe(choiceInput('first-answer'));

		await userEvent.click(choiceInput('first-answer'));
		await clickOn(byTestId('next'));
		const second = byTestId('second');

		expect(second.hasAttribute('data-active')).toBe(true);
		expect(document.activeElement).toBe(second);

		await clickOn(byTestId('submit'));

		expect(document.activeElement).toBe(choiceInput('second-answer'));
	});

	it('submits an intentional final skip through the native form [qst-75]', async () => {
		const state = { status: 'unanswered', submittedStatus: '', submittedValues: [] as FormDataEntryValue[] };
		await renderQuestionnaire(
			`
			<form brnQuestionnaire data-testid="root" defaultItem="timing" (submit)="submitted($event)">
				<fieldset brnQuestionnaireItem name="timing" (statusChange)="status($event)">
					<legend brnQuestionnaireTitle>When?</legend>
					${choiceTemplate('today', 'today', 'Today')}
				</fieldset>
				<button brnQuestionnaireSkip data-testid="skip">Skip</button>
				<button brnQuestionnaireSubmit>Submit</button>
			</form>
		`,
			{
				status: (value: string) => {
					state.status = value;
				},
				submitted: (event: Event) => {
					event.preventDefault();
					state.submittedStatus = state.status;
					state.submittedValues = formData().getAll('timing');
				},
			},
		);

		await clickOn(byTestId('skip'));

		expect(state.submittedStatus).toBe('skipped');
		expect(state.submittedValues).toEqual([]);
	});

	it('preserves inactive answers and restores native defaults on reset [qst-76]', async () => {
		await renderQuestionnaire(`
			<form brnQuestionnaire data-testid="root" defaultItem="channel">
				<fieldset brnQuestionnaireItem data-testid="channel" name="channel" required>
					<legend brnQuestionnaireTitle>Channel</legend>
					${choiceTemplate('email', 'email', 'Email', 'defaultChecked')}
				</fieldset>
				<fieldset brnQuestionnaireItem data-testid="detail" multiple name="detail" required>
					<legend brnQuestionnaireTitle>Detail</legend>
					<input brnQuestionnaireInput data-testid="detail-input" aria-label="Detail" defaultValue="Default detail" />
					<input brnQuestionnaireInput data-testid="controlled-detail-input" aria-label="Controlled detail" readonly value="Controlled detail" />
				</fieldset>
				<button brnQuestionnairePrevious data-testid="previous">Previous</button>
				<button brnQuestionnaireNext data-testid="next">Next</button>
				<button data-testid="reset" type="reset">Reset</button>
			</form>
		`);

		await userEvent.click(byTestId('next'));
		await userEvent.clear(input('detail-input'));
		await userEvent.type(input('detail-input'), 'Custom detail');
		await clickOn(byTestId('previous'));

		expect(formData().get('channel')).toBe('email');
		expect(formData().get('detail')).toBe('Custom detail');

		await clickOn(byTestId('reset'));

		expect(byTestId('channel').hidden).toBe(false);
		expect(byTestId('detail').hidden).toBe(true);
		expect(choiceInput('email').checked).toBe(true);
		expect(input('detail-input').value).toBe('Default detail');
		expect(input('controlled-detail-input').value).toBe('Controlled detail');
	});
});
