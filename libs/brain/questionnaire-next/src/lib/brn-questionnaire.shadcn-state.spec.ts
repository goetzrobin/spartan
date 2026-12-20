import {
	byTestId,
	choiceInput,
	choiceTemplate,
	choose,
	click,
	itemTemplate,
	renderQuestionnaire,
	settle,
	type,
} from './brn-questionnaire-testing.test';

const item = (name: string) => byTestId<HTMLFieldSetElement>(name);
const form = () => byTestId<HTMLFormElement>('root');
const button = (name: string) => byTestId<HTMLButtonElement>(name);
const freeform = (name: string) => byTestId<HTMLInputElement>(name);

async function submit(): Promise<void> {
	form().dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
	await settle();
}

async function reset(): Promise<void> {
	form().reset();
	await settle();
}

describe('BrnQuestionnaire (shadcn state)', () => {
	it('allows fixed and freeform answers in a multiple item [qst-30]', async () => {
		const submissions: Event[] = [];
		await renderQuestionnaire(
			`
			<form brnQuestionnaire data-testid="root" defaultItem="signals" (submit)="submitted($event)">
				<fieldset brnQuestionnaireItem data-testid="signals" multiple required name="signals">
					<legend brnQuestionnaireTitle>Signals</legend>
					${choiceTemplate('progress', 'progress', 'Progress')}
					${choiceTemplate('risks', 'risks', 'Risks')}
					<input brnQuestionnaireInput data-testid="signals-input" aria-label="Another signal" />
				</fieldset>
				<button brnQuestionnaireSubmit data-testid="submit">Submit</button>
			</form>
		`,
			{
				submitted: (event: Event) => {
					event.preventDefault();
					submissions.push(event);
				},
			},
		);

		expect(choiceInput('progress').type).toBe('checkbox');
		expect(item('signals').hasAttribute('data-multiple')).toBe(true);
		expect(button('submit').disabled).toBe(false);

		await choose('progress');
		await choose('risks');
		await type(freeform('signals-input'), 'Decisions');

		expect(button('submit').disabled).toBe(false);
		expect(new FormData(form()).getAll('signals')).toEqual(['progress', 'risks', 'Decisions']);

		await click(button('submit'));

		expect(submissions).toHaveLength(1);

		await choose('progress');

		expect(new FormData(form()).getAll('signals')).toEqual(['risks', 'Decisions']);
	});

	it('preserves a compatible selection when multiple changes [qst-31]', async () => {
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

		await choose('first-signal');
		await choose('second-signal');

		expect(new FormData(form()).getAll('signals')).toEqual(['first', 'second']);

		await click(button('toggle-multiple'));

		expect(choiceInput('first-signal').type).toBe('radio');
		expect(choiceInput('first-signal').checked).toBe(true);
		expect(choiceInput('second-signal').checked).toBe(false);
		expect(new FormData(form()).getAll('signals')).toEqual(['first']);
		expect(item('signals').dataset['status']).toBe('answered');

		await click(button('toggle-multiple'));

		expect(choiceInput('first-signal').type).toBe('checkbox');
		expect(choiceInput('first-signal').checked).toBe(true);
		expect(choiceInput('second-signal').checked).toBe(false);
	});

	it('treats an intentional skip as valid for an optional external error [qst-33]', async () => {
		await renderQuestionnaire(`
			<form brnQuestionnaire data-testid="root" defaultItem="optional">
				<fieldset brnQuestionnaireItem data-testid="optional" itemInvalid name="optional">
					<legend brnQuestionnaireTitle>Optional</legend>
					${choiceTemplate('optional-choice', 'answer', 'Answer')}
					<p brnQuestionnaireError data-testid="optional-error">This answer is not valid.</p>
				</fieldset>
				${itemTemplate('required', 'required')}
				<button brnQuestionnairePrevious data-testid="previous">Previous</button>
				<button brnQuestionnaireSkip data-testid="skip">Skip</button>
				<button brnQuestionnaireNext data-testid="next">Next</button>
			</form>
		`);

		expect(item('optional').getAttribute('aria-invalid')).toBe('true');

		await click(button('skip'));

		expect(item('required').hasAttribute('data-active')).toBe(true);

		await click(button('previous'));

		expect(item('optional').dataset['status']).toBe('skipped');
		expect(item('optional').hasAttribute('aria-invalid')).toBe(false);
		expect(byTestId('optional-error').hidden).toBe(true);

		await choose('optional-choice');

		expect(item('optional').dataset['status']).toBe('answered');
		expect(item('optional').getAttribute('aria-invalid')).toBe('true');

		await click(button('next'));

		expect(item('optional').hasAttribute('data-active')).toBe(true);
		expect(document.activeElement).toBe(choiceInput('optional-choice'));
	});

	it('keeps validation active until an attempted item remains valid [qst-36]', async () => {
		await renderQuestionnaire(`
			<form brnQuestionnaire data-testid="root" defaultItem="answer">
				<fieldset brnQuestionnaireItem data-testid="answer" multiple required name="answer">
					<legend brnQuestionnaireTitle>Answer</legend>
					${choiceTemplate('fixed', 'fixed', 'Fixed')}
					<input brnQuestionnaireInput data-testid="answer-input" aria-label="Another answer" />
					<p brnQuestionnaireError data-testid="answer-error"></p>
				</fieldset>
				<button brnQuestionnaireSubmit data-testid="submit">Submit</button>
			</form>
		`);
		const error = () => byTestId('answer-error');

		await submit();
		expect(error().hidden).toBe(false);

		await type(freeform('answer-input'), ' ');
		expect(error().hidden).toBe(false);

		await choose('fixed');
		expect(error().hidden).toBe(true);

		await choose('fixed');
		expect(error().hidden).toBe(false);

		await type(freeform('answer-input'), 'Valid');
		expect(error().hidden).toBe(true);

		await type(freeform('answer-input'), '');
		expect(error().hidden).toBe(false);
	});

	it('keeps live answers when default props change and uses new defaults on reset [qst-37]', async () => {
		await renderQuestionnaire(
			`
			<form brnQuestionnaire data-testid="root" defaultItem="defaults">
				<fieldset brnQuestionnaireItem data-testid="defaults" multiple required name="defaults">
					<legend brnQuestionnaireTitle>Defaults</legend>
					${choiceTemplate('primary-choice', 'primary', 'Primary', '[defaultChecked]="changed"')}
					${choiceTemplate('secondary-choice', 'secondary', 'Secondary')}
					<input brnQuestionnaireInput data-testid="default-input" aria-label="Default input"
						[defaultValue]="changed ? '' : 'Initial'" />
				</fieldset>
				<button type="button" data-testid="change-defaults" (click)="changed = true">Change defaults</button>
			</form>
		`,
			{ changed: false },
		);

		await type(freeform('default-input'), 'Edited');
		await choose('secondary-choice');
		await click(button('change-defaults'));

		expect(freeform('default-input').value).toBe('Edited');
		expect(choiceInput('secondary-choice').checked).toBe(true);
		expect(item('defaults').dataset['status']).toBe('answered');

		await reset();

		expect(freeform('default-input').value).toBe('');
		expect(choiceInput('primary-choice').checked).toBe(true);
		expect(choiceInput('secondary-choice').checked).toBe(false);
		expect(item('defaults').dataset['status']).toBe('answered');
	});

	it('keeps Enter metadata on only the selected freeform answer [qst-38]', async () => {
		await renderQuestionnaire(`
			<form brnQuestionnaire data-testid="root" defaultItem="answer" shortcuts="letters">
				<fieldset brnQuestionnaireItem data-testid="answer" required name="answer">
					<legend brnQuestionnaireTitle>Answer</legend>
					${choiceTemplate('fixed', 'fixed', 'Fixed')}
					<input brnQuestionnaireInput data-testid="answer-input" aria-label="Another answer" />
				</fieldset>
			</form>
		`);

		await type(freeform('answer-input'), 'Draft');

		expect(freeform('answer-input').getAttribute('aria-keyshortcuts')).toBe('Enter');

		await choose('fixed');

		expect(freeform('answer-input').value).toBe('Draft');
		expect(freeform('answer-input').hasAttribute('aria-keyshortcuts')).toBe(false);
	});

	it('registers every Description and Error while they remain mounted [qst-39]', async () => {
		await renderQuestionnaire(
			`
			<form brnQuestionnaire data-testid="root" defaultItem="answer">
				<fieldset brnQuestionnaireItem data-testid="answer" required name="answer">
					<legend brnQuestionnaireTitle>Answer</legend>
					<p brnQuestionnaireDescription id="description-one">First description</p>
					@if (details) {
						<p brnQuestionnaireDescription id="description-two">Second description</p>
					}
					${choiceTemplate('answer-choice', 'answer', 'Answer')}
					<p brnQuestionnaireError id="error-one">First error</p>
					@if (details) {
						<p brnQuestionnaireError id="error-two">Second error</p>
					}
				</fieldset>
				<button brnQuestionnaireSubmit>Submit</button>
				<button type="button" data-testid="toggle-details" (click)="details = false">Hide details</button>
			</form>
		`,
			{ details: true },
		);

		expect(item('answer').getAttribute('aria-describedby')).toBe('description-one description-two');

		await submit();

		expect(item('answer').getAttribute('aria-describedby')).toBe('description-one description-two error-one error-two');

		await click(button('toggle-details'));

		expect(item('answer').getAttribute('aria-describedby')).toBe('description-one error-one');
	});

	it('resets answers, skips, validation, and the initial item [qst-40]', async () => {
		await renderQuestionnaire(`
			<form brnQuestionnaire data-testid="root" defaultItem="channels">
				<fieldset brnQuestionnaireItem data-testid="channels" multiple name="channels">
					<legend brnQuestionnaireTitle>Channels</legend>
					${choiceTemplate('email', 'email', 'Email', 'defaultChecked')}
					${choiceTemplate('chat', 'chat', 'Chat')}
				</fieldset>
				${itemTemplate('detail', 'required')}
				<button brnQuestionnairePrevious data-testid="previous">Previous</button>
				<button brnQuestionnaireSkip data-testid="skip">Skip</button>
				<button brnQuestionnaireNext data-testid="next">Next</button>
				<button brnQuestionnaireSubmit data-testid="submit">Submit</button>
			</form>
		`);

		await choose('chat');
		await click(button('skip'));
		await choose('detail-choice');

		expect(item('detail').hasAttribute('data-active')).toBe(true);
		expect(choiceInput('email').checked).toBe(false);
		expect(choiceInput('chat').checked).toBe(false);

		await reset();

		expect(item('channels').hasAttribute('data-active')).toBe(true);
		expect(item('channels').dataset['status']).toBe('answered');
		expect(choiceInput('email').checked).toBe(true);
		expect(choiceInput('chat').checked).toBe(false);
	});

	it('skips disabled items and registers in Strict Mode [qst-41]', async () => {
		await renderQuestionnaire(`
			<form brnQuestionnaire data-testid="root" defaultItem="first">
				<div brnQuestionnaireProgress #progress="brnQuestionnaireProgress" data-testid="progress">{{ progress.label() }}</div>
				${itemTemplate('first', 'required')}
				${itemTemplate('disabled', 'disabled required')}
				${itemTemplate('last', 'required')}
				<button brnQuestionnaireNext data-testid="next">Next</button>
			</form>
		`);
		const progress = () => byTestId('progress').textContent?.trim();

		expect(progress()).toBe('Question 1 of 2');

		await choose('first-choice');
		await click(button('next'));

		expect(item('last').hasAttribute('data-active')).toBe(true);
		expect(item('disabled').hidden).toBe(true);
		expect(progress()).toBe('Question 2 of 2');
	});

	it('reconciles inserted and removed answers in DOM order [qst-43]', async () => {
		const view = await renderQuestionnaire(
			`
			<form brnQuestionnaire data-testid="root" defaultItem="answers" shortcuts="letters">
				<fieldset brnQuestionnaireItem data-testid="answers" name="answers">
					<legend brnQuestionnaireTitle>Choose an answer</legend>
					${choiceTemplate('first-answer', 'first', 'First')}
					@if (includeMiddle) {
						${choiceTemplate('middle-answer', 'middle', 'Middle')}
					}
					${choiceTemplate('last-answer', 'last', 'Last')}
				</fieldset>
			</form>
		`,
			{ includeMiddle: false },
		);
		const rerender = async (includeMiddle: boolean) => {
			Object.assign(view.fixture.componentInstance, { includeMiddle });
			view.fixture.changeDetectorRef.markForCheck();
			view.detectChanges();
			await settle();
		};
		const shortcut = (testId: string) => byTestId(testId).dataset['shortcut'];

		expect(shortcut('first-answer')).toBe('A');
		expect(shortcut('last-answer')).toBe('B');

		await rerender(true);

		expect(shortcut('first-answer')).toBe('A');
		expect(shortcut('middle-answer')).toBe('B');
		expect(shortcut('last-answer')).toBe('C');

		await rerender(false);

		expect(document.querySelector('[data-testid="middle-answer"]')).toBeNull();
		expect(shortcut('last-answer')).toBe('B');
	});
});
