import {
	byTestId,
	choiceInput,
	choiceTemplate,
	choose,
	click,
	keydown,
	renderQuestionnaire,
	type,
} from './brn-questionnaire-testing.test';

const item = (name: string) => byTestId<HTMLFieldSetElement>(name);
const progress = () => byTestId('progress');
const form = () => byTestId<HTMLFormElement>('root');
const button = (name: string) => byTestId<HTMLButtonElement>(name);
const freeform = (name: string) => byTestId<HTMLInputElement>(name);

describe('BrnQuestionnaire (shadcn navigation)', () => {
	it('owns its ordered items, progress, and navigation [qst-1]', async () => {
		await renderQuestionnaire();

		expect(progress().textContent?.trim()).toBe('Question 1 of 2');
		expect(form().dataset['current']).toBe('1');
		expect(form().hasAttribute('data-first')).toBe(true);
		expect(item('scope').hasAttribute('data-active')).toBe(true);
		expect(item('detail').hidden).toBe(true);
		expect(freeform('scope-input').id).not.toBe('');
		expect(freeform('scope-input').hasAttribute('name')).toBe(false);
		expect(button('previous').hasAttribute('data-hidden')).toBe(true);
		expect(button('next').hasAttribute('data-visible')).toBe(true);
		expect(button('next').disabled).toBe(false);
		expect(button('next').dataset['status']).toBe('unanswered');
		expect(button('submit').hasAttribute('data-hidden')).toBe(true);

		await click(button('next'));

		expect(item('scope').hasAttribute('data-active')).toBe(true);
		expect(item('scope').getAttribute('aria-invalid')).toBe('true');
		expect(byTestId('scope-error').hidden).toBe(false);
		expect(document.activeElement).toBe(choiceInput('scope-delegation'));

		await choose('scope-delegation');

		expect(item('scope').hasAttribute('aria-invalid')).toBe(false);
		expect(button('next').dataset['status']).toBe('answered');
		await click(button('next'));

		expect(progress().textContent?.trim()).toBe('Question 2 of 2');
		expect(form().hasAttribute('data-last')).toBe(true);
		expect(item('scope').hidden).toBe(true);
		expect(item('detail').hasAttribute('data-active')).toBe(true);
		expect(button('previous').hasAttribute('data-visible')).toBe(true);
		expect(button('next').hasAttribute('data-hidden')).toBe(true);
		expect(button('submit').hasAttribute('data-visible')).toBe(true);
		expect(button('submit').dataset['status']).toBe('unanswered');

		await click(button('submit'));

		expect(item('detail').getAttribute('aria-invalid')).toBe('true');
		expect(byTestId('detail-error').hidden).toBe(false);
		expect(document.activeElement).toBe(choiceInput('detail-focused'));

		await choose('detail-focused');

		expect(item('detail').hasAttribute('aria-invalid')).toBe(false);
		expect(button('submit').dataset['status']).toBe('answered');
		await click(button('previous'));

		expect(item('scope').hasAttribute('data-active')).toBe(true);
		expect(choiceInput('scope-delegation').checked).toBe(true);
	});

	it('moves between items with horizontal arrows outside radios and text entry [qst-2]', async () => {
		await renderQuestionnaire();

		expect(item('scope').getAttribute('aria-keyshortcuts')).toBe('Meta+Enter Control+Enter ArrowUp ArrowDown');
		await keydown(item('scope'), 'ArrowRight');
		expect(item('scope').hasAttribute('data-active')).toBe(true);

		await choose('scope-delegation');
		expect(item('scope').getAttribute('aria-keyshortcuts')).toBe(
			'Meta+Enter Control+Enter ArrowUp ArrowDown ArrowRight',
		);

		await keydown(choiceInput('scope-delegation'), 'ArrowRight');
		await keydown(item('scope'), 'ArrowRight', { ctrlKey: true });
		await keydown(item('scope'), 'ArrowRight', { repeat: true });
		expect(item('scope').hasAttribute('data-active')).toBe(true);

		await keydown(item('scope'), 'ArrowRight');
		expect(item('detail').hasAttribute('data-active')).toBe(true);
		expect(item('detail').getAttribute('aria-keyshortcuts')).toBe(
			'Meta+Enter Control+Enter ArrowUp ArrowDown ArrowLeft',
		);
		expect(document.activeElement).toBe(item('detail'));

		await keydown(item('detail'), 'ArrowLeft');
		expect(item('scope').hasAttribute('data-active')).toBe(true);
		expect(document.activeElement).toBe(item('scope'));

		await type(freeform('scope-input'), 'A custom answer');
		await keydown(freeform('scope-input'), 'ArrowRight');
		expect(item('scope').hasAttribute('data-active')).toBe(true);

		await keydown(button('next'), 'ArrowRight');
		expect(item('detail').hasAttribute('data-active')).toBe(true);
	});

	it('moves vertical focus across fixed and freeform answers [qst-3]', async () => {
		await renderQuestionnaire();
		await choose('scope-questions');
		await keydown(choiceInput('scope-questions'), 'ArrowDown');
		expect(document.activeElement).toBe(freeform('scope-input'));
		expect(choiceInput('scope-questions').checked).toBe(true);

		await keydown(freeform('scope-input'), 'ArrowUp');
		expect(document.activeElement).toBe(choiceInput('scope-questions'));
		expect(choiceInput('scope-questions').checked).toBe(true);

		await keydown(choiceInput('scope-questions'), 'ArrowDown');
		await keydown(freeform('scope-input'), 'ArrowDown');
		expect(document.activeElement).toBe(choiceInput('scope-delegation'));
		expect(choiceInput('scope-delegation').checked).toBe(true);

		await type(freeform('scope-input'), 'A custom answer');
		await keydown(freeform('scope-input'), 'ArrowUp');
		expect(document.activeElement).toBe(freeform('scope-input'));
		await keydown(freeform('scope-input'), 'ArrowDown');
		expect(document.activeElement).toBe(freeform('scope-input'));

		item('scope').focus();
		await keydown(item('scope'), 'ArrowRight');
		await keydown(item('detail'), 'ArrowDown');
		expect(document.activeElement).toBe(choiceInput('detail-focused'));
		expect(choiceInput('detail-focused').checked).toBe(true);

		item('detail').focus();
		await keydown(item('detail'), 'ArrowLeft');
		await keydown(item('scope'), 'ArrowDown');
		expect(document.activeElement).toBe(freeform('scope-input'));
		expect(freeform('scope-input').value).toBe('A custom answer');
	});

	it('moves vertical focus through multiple choices without toggling [qst-4]', async () => {
		await renderQuestionnaire(`
			<form brnQuestionnaire data-testid="root" defaultItem="multiple">
				<fieldset brnQuestionnaireItem data-testid="multiple" multiple name="multiple" required>
					<legend brnQuestionnaireTitle>Choose several</legend>
					${choiceTemplate('first', 'first', 'First')}
					${choiceTemplate('second', 'second', 'Second')}
				</fieldset>
			</form>
		`);

		item('multiple').focus();
		await keydown(item('multiple'), 'ArrowDown');
		expect(document.activeElement).toBe(choiceInput('first'));
		expect(choiceInput('first').checked).toBe(false);

		await keydown(choiceInput('first'), 'ArrowDown');
		expect(document.activeElement).toBe(choiceInput('second'));
		expect(choiceInput('second').checked).toBe(false);

		item('multiple').focus();
		await keydown(item('multiple'), 'ArrowUp');
		expect(document.activeElement).toBe(choiceInput('second'));
		expect(choiceInput('second').checked).toBe(false);
	});

	const answerTemplate = (inputType: string) => `
		<form brnQuestionnaire data-testid="root" defaultItem="answer">
			<fieldset brnQuestionnaireItem data-testid="answer" name="answer">
				<legend brnQuestionnaireTitle>Enter an answer</legend>
				${choiceTemplate('fixed', 'fixed', 'Fixed')}
				<input brnQuestionnaireInput data-testid="answer-input" aria-label="Custom answer" type="${inputType}" />
			</fieldset>
		</form>
	`;

	async function movesOutOf(inputType: string): Promise<void> {
		await renderQuestionnaire(answerTemplate(inputType));
		await keydown(freeform('answer-input'), 'ArrowUp');
		expect(document.activeElement).toBe(choiceInput('fixed'));
		expect(choiceInput('fixed').checked).toBe(true);
	}

	async function staysIn(inputType: string): Promise<void> {
		await renderQuestionnaire(answerTemplate(inputType));
		const input = freeform('answer-input');
		await keydown(input, 'ArrowUp');
		expect(document.activeElement).toBe(input);
		await keydown(input, 'ArrowDown');
		expect(document.activeElement).toBe(input);
	}

	it('moves vertically out of an empty email input [qst-5]', async () => {
		await movesOutOf('email');
	});

	it('moves vertically out of an empty password input [qst-6]', async () => {
		await movesOutOf('password');
	});

	it('moves vertically out of an empty search input [qst-7]', async () => {
		await movesOutOf('search');
	});

	it('moves vertically out of an empty tel input [qst-8]', async () => {
		await movesOutOf('tel');
	});

	it('moves vertically out of an empty text input [qst-9]', async () => {
		await movesOutOf('text');
	});

	it('moves vertically out of an empty url input [qst-10]', async () => {
		await movesOutOf('url');
	});

	it('keeps vertical arrows native for an empty date input [qst-11]', async () => {
		await staysIn('date');
	});

	it('keeps vertical arrows native for an empty datetime-local input [qst-12]', async () => {
		await staysIn('datetime-local');
	});

	it('keeps vertical arrows native for an empty month input [qst-13]', async () => {
		await staysIn('month');
	});

	it('keeps vertical arrows native for an empty number input [qst-14]', async () => {
		await staysIn('number');
	});

	it('keeps vertical arrows native for an empty time input [qst-15]', async () => {
		await staysIn('time');
	});

	it('keeps vertical arrows native for an empty week input [qst-16]', async () => {
		await staysIn('week');
	});
});
