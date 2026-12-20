import {
	byTestId,
	choiceInput,
	choose,
	click,
	itemTemplate,
	keydown,
	renderQuestionnaire,
	settle,
} from './brn-questionnaire-testing.test';

const item = (name: string) => byTestId<HTMLFieldSetElement>(name);
const progress = () => byTestId('progress');
const button = (name: string) => byTestId<HTMLButtonElement>(name);

describe('BrnQuestionnaire (shadcn first render)', () => {
	it('does not treat ArrowRight as an implicit skip [qst-20]', async () => {
		const statuses: string[] = [];
		await renderQuestionnaire(
			`
			<form brnQuestionnaire data-testid="root" defaultItem="optional">
				${itemTemplate('optional', '(statusChange)="status($event)"')}
				${itemTemplate('next', 'required')}
				<button brnQuestionnairePrevious data-testid="previous">Previous</button>
				<button brnQuestionnaireSkip data-testid="skip">Skip</button>
			</form>
		`,
			{ status: (value: string) => statuses.push(value) },
		);

		await keydown(item('optional'), 'ArrowRight');

		expect(item('optional').hasAttribute('data-active')).toBe(true);
		expect(item('optional').dataset['status']).toBe('unanswered');
		expect(statuses).toEqual([]);

		await click(button('skip'));
		await click(button('previous'));

		expect(item('optional').dataset['status']).toBe('skipped');
		expect(item('optional').getAttribute('aria-keyshortcuts')).toBe(
			'Meta+Enter Control+Enter ArrowUp ArrowDown ArrowRight',
		);

		await keydown(item('optional'), 'ArrowRight');

		expect(item('next').hasAttribute('data-active')).toBe(true);
	});

	it('activates the first enabled item without reporting initialization as navigation [qst-21]', async () => {
		const changes: string[] = [];
		await renderQuestionnaire(
			`
			<form brnQuestionnaire data-testid="root" (itemChange)="itemChanged($event)">
				<div brnQuestionnaireProgress #progress="brnQuestionnaireProgress" data-testid="progress">{{ progress.label() }}</div>
				${itemTemplate('disabled', 'disabled')}
				${itemTemplate('first', 'required')}
				${itemTemplate('second', 'required')}
			</form>
		`,
			{ itemChanged: (name: string) => changes.push(name) },
		);

		expect(item('first').hasAttribute('data-active')).toBe(true);
		expect(item('disabled').hidden).toBe(true);
		expect(progress().textContent?.trim()).toBe('Question 1 of 2');
		expect(progress().getAttribute('aria-label')).toBe('Questionnaire progress');
		expect(changes).toEqual([]);
		expect(document.activeElement).toBe(document.body);
	});

	it('records an intentional skip separately from an unanswered item [qst-32]', async () => {
		const statuses: string[] = [];
		await renderQuestionnaire(
			`
			<form brnQuestionnaire data-testid="root" defaultItem="plan" (submit)="submitted($event)">
				${itemTemplate('plan', 'required')}
				${itemTemplate('timing', '(statusChange)="status($event)"')}
				${itemTemplate('owner', 'required')}
				<button brnQuestionnairePrevious data-testid="previous">Previous</button>
				<button brnQuestionnaireSkip data-testid="skip">Skip</button>
				<button brnQuestionnaireNext data-testid="next">Next</button>
				<button brnQuestionnaireSubmit data-testid="submit">Submit</button>
			</form>
		`,
			{ status: (value: string) => statuses.push(value) },
		);

		expect(button('skip').hidden).toBe(true);

		await choose('plan-choice');
		await click(button('next'));

		expect(item('timing').dataset['status']).toBe('unanswered');
		expect(button('skip').hidden).toBe(false);
		expect(button('next').disabled).toBe(false);

		await choose('timing-choice');

		expect(item('timing').dataset['status']).toBe('answered');
		expect(button('next').disabled).toBe(false);

		await click(button('skip'));

		expect(item('owner').hasAttribute('data-active')).toBe(true);
		expect(choiceInput('timing-choice').checked).toBe(false);
		expect(statuses).toEqual(['answered', 'skipped']);

		await click(button('previous'));

		expect(item('timing').dataset['status']).toBe('skipped');
		expect(button('next').disabled).toBe(false);

		await choose('timing-choice');

		expect(item('timing').dataset['status']).toBe('answered');
		expect(statuses.at(-1)).toBe('answered');
	});

	it('reconciles inserted and removed items in DOM order [qst-42]', async () => {
		const changes: string[] = [];
		const view = await renderQuestionnaire(
			`
			<form brnQuestionnaire data-testid="root" defaultItem="first" (itemChange)="itemChanged($event)">
				<div brnQuestionnaireProgress #progress="brnQuestionnaireProgress" data-testid="progress">{{ progress.label() }}</div>
				${itemTemplate('first', 'required')}
				@if (includeMiddle) {
					${itemTemplate('middle', 'required')}
				}
				${itemTemplate('last', 'required')}
				<button brnQuestionnaireNext data-testid="next">Next</button>
			</form>
		`,
			{ includeMiddle: false, itemChanged: (name: string) => changes.push(name) },
		);
		const rerender = async (includeMiddle: boolean) => {
			Object.assign(view.fixture.componentInstance, { includeMiddle });
			view.fixture.changeDetectorRef.markForCheck();
			view.detectChanges();
			await view.fixture.whenStable();
			await settle();
			view.detectChanges();
		};

		expect(progress().textContent?.trim()).toBe('Question 1 of 2');

		await rerender(true);

		expect(progress().textContent?.trim()).toBe('Question 1 of 3');

		await choose('first-choice');
		await click(button('next'));

		expect(item('middle').hasAttribute('data-active')).toBe(true);

		await rerender(false);

		expect(item('first').hasAttribute('data-active')).toBe(true);
		expect(progress().textContent?.trim()).toBe('Question 1 of 2');
		expect(changes).toEqual(['middle', 'first']);
	});
});
