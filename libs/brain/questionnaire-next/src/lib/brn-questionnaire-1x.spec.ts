import { By } from '@angular/platform-browser';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { BrnQuestionnaireImports } from '../index';
import { baseTemplate, setup } from './brn-questionnaire-1x-fixture.test';
import { BrnQuestionnaireProgress } from './brn-questionnaire-progress';

describe('BrnQuestionnaire', () => {
	it('shows the first item and navigates forward after answering [old-qst-1]', async () => {
		const { user } = await setup(baseTemplate);

		expect(screen.getByTestId('item-color').hasAttribute('hidden')).toBe(false);
		expect(screen.getByTestId('item-size').hasAttribute('hidden')).toBe(true);
		expect(screen.getByTestId('next').hasAttribute('hidden')).toBe(false);
		expect(screen.getByTestId('submit').hasAttribute('hidden')).toBe(true);

		await user.click(screen.getByLabelText('Red'));
		await user.click(screen.getByTestId('next'));

		expect(screen.getByTestId('item-color').hasAttribute('hidden')).toBe(true);
		expect(screen.getByTestId('item-size').hasAttribute('hidden')).toBe(false);
	});

	it('exposes filled segments for the current position [old-qst-2]', async () => {
		const { user, view } = await setup(baseTemplate);

		const progress = view.fixture.debugElement
			.query(By.directive(BrnQuestionnaireProgress))
			.injector.get(BrnQuestionnaireProgress);

		// First item (index 0) → single filled segment.
		expect(progress.segments()).toEqual([true, false, false]);

		await user.click(screen.getByLabelText('Red'));
		await user.click(screen.getByTestId('next'));

		// Second item (index 1) → two filled segments.
		view.detectChanges();
		expect(progress.segments()).toEqual([true, true, false]);
	});

	it('blocks next when a required item is unanswered [old-qst-3]', async () => {
		const { user } = await setup(baseTemplate);

		await user.click(screen.getByTestId('next'));

		expect(screen.getByTestId('item-color').hasAttribute('hidden')).toBe(false);
		expect(screen.getByTestId('error-color').hasAttribute('hidden')).toBe(false);
		expect(screen.getByTestId('error-color').getAttribute('role')).toBe('alert');
	});

	it('formats validation copy from requiredMessage and optionalMessage [old-qst-4]', async () => {
		const i18nTemplate = baseTemplate
			.replace(
				'<p brnQuestionnaireError data-testid="error-color"></p>',
				'<p brnQuestionnaireError #errorColor="brnQuestionnaireError" requiredMessage="Pflichtfeld." data-testid="error-color">{{ errorColor.defaultMessage() }}</p>',
			)
			.replace(
				`</div>
			</fieldset>

			<fieldset brnQuestionnaireItem name="finish" required data-testid="item-finish">`,
				`</div>
				<p brnQuestionnaireError #errorSize="brnQuestionnaireError" optionalMessage="Optional auswählen oder überspringen." data-testid="error-size">{{ errorSize.defaultMessage() }}</p>
			</fieldset>

			<fieldset brnQuestionnaireItem name="finish" required data-testid="item-finish">`,
			);

		const { user } = await setup(i18nTemplate);

		await user.click(screen.getByTestId('next'));
		expect(screen.getByTestId('error-color').textContent).toBe('Pflichtfeld.');

		await user.click(screen.getByLabelText('Red'));
		await user.click(screen.getByTestId('next'));
		await user.click(screen.getByTestId('next'));

		expect(screen.getByTestId('error-size').textContent).toBe('Optional auswählen oder überspringen.');
	});

	it('allows skipping optional items [old-qst-5]', async () => {
		const { user } = await setup(baseTemplate);

		await user.click(screen.getByLabelText('Blue'));
		await user.click(screen.getByTestId('next'));

		expect(screen.getByTestId('skip').hasAttribute('hidden')).toBe(false);
		await user.click(screen.getByTestId('skip'));

		expect(screen.getByTestId('item-finish').hasAttribute('hidden')).toBe(false);
		expect(screen.getByTestId('submit').hasAttribute('hidden')).toBe(false);
	});

	it('navigates back with previous [old-qst-6]', async () => {
		const { user } = await setup(baseTemplate);

		await user.click(screen.getByLabelText('Red'));
		await user.click(screen.getByTestId('next'));
		expect(screen.getByTestId('item-size').hasAttribute('hidden')).toBe(false);

		await user.click(screen.getByTestId('previous'));

		expect(screen.getByTestId('item-color').hasAttribute('hidden')).toBe(false);
		expect(screen.getByTestId('item-size').hasAttribute('hidden')).toBe(true);
	});

	it('blocks submit and jumps to the first unanswered required item [old-qst-7]', async () => {
		const { user } = await setup(baseTemplate);

		await user.click(screen.getByLabelText('Red'));
		await user.click(screen.getByTestId('next'));
		await user.click(screen.getByTestId('skip'));

		expect(screen.getByTestId('item-finish').hasAttribute('hidden')).toBe(false);
		await user.click(screen.getByTestId('submit'));

		expect(screen.getByTestId('item-finish').hasAttribute('hidden')).toBe(false);
		expect(screen.getByTestId('error-finish').hasAttribute('hidden')).toBe(false);
	});

	it('supports multiple selection [old-qst-8]', async () => {
		const multipleTemplate = `
			<form brnQuestionnaire [items]="items" defaultItem="tags">
				<fieldset brnQuestionnaireItem name="tags" multiple>
					<legend brnQuestionnaireTitle>Tags</legend>
					<div brnQuestionnaireChoices>
						<label brnQuestionnaireChoice value="a">
							<input brnQuestionnaireChoiceInput />
							<span brnQuestionnaireChoiceLabel>A</span>
						</label>
						<label brnQuestionnaireChoice value="b">
							<input brnQuestionnaireChoiceInput />
							<span brnQuestionnaireChoiceLabel>B</span>
						</label>
					</div>
				</fieldset>
				<button brnQuestionnaireSubmit>Submit</button>
			</form>
		`;

		const view = await render(multipleTemplate, {
			imports: [...BrnQuestionnaireImports],
			componentProperties: {
				items: [{ name: 'tags', choices: [{ value: 'a' }, { value: 'b' }] }],
			},
		});
		view.detectChanges();
		const user = userEvent.setup();

		const a = screen.getByLabelText('A') as HTMLInputElement;
		const b = screen.getByLabelText('B') as HTMLInputElement;

		expect(a.type).toBe('checkbox');
		await user.click(a);
		await user.click(b);
		expect(a.checked).toBe(true);
		expect(b.checked).toBe(true);
	});

	it('selects a choice via letter shortcut [old-qst-9]', async () => {
		const { view } = await setup(baseTemplate);
		const form = screen.getByTestId('form');
		const blue = screen.getByLabelText('Blue') as HTMLInputElement;

		form.dispatchEvent(new KeyboardEvent('keydown', { key: 'b', bubbles: true, cancelable: true }));
		view.detectChanges();

		expect(blue.checked).toBe(true);
	});

	it('selects a choice via number shortcut [old-qst-10]', async () => {
		const numbersTemplate = `
			<form brnQuestionnaire [items]="items" defaultItem="color" shortcuts="numbers" data-testid="form">
				<fieldset brnQuestionnaireItem name="color" required>
					<legend brnQuestionnaireTitle>Color</legend>
					<div brnQuestionnaireChoices>
						<label brnQuestionnaireChoice value="red">
							<input brnQuestionnaireChoiceInput />
							<span brnQuestionnaireChoiceLabel>Red</span>
							<span brnQuestionnaireChoiceShortcut></span>
						</label>
						<label brnQuestionnaireChoice value="blue">
							<input brnQuestionnaireChoiceInput />
							<span brnQuestionnaireChoiceLabel>Blue</span>
							<span brnQuestionnaireChoiceShortcut></span>
						</label>
					</div>
				</fieldset>
			</form>
		`;

		const { view } = await setup(numbersTemplate, {
			items: [{ name: 'color', required: true, choices: [{ value: 'red' }, { value: 'blue' }] }],
		});
		const form = screen.getByTestId('form');
		const blue = screen.getByLabelText('Blue') as HTMLInputElement;

		form.dispatchEvent(new KeyboardEvent('keydown', { key: '2', bubbles: true, cancelable: true }));
		view.detectChanges();

		expect(blue.checked).toBe(true);
	});

	it('confirms the current answered item with Enter [old-qst-11]', async () => {
		const { user, view } = await setup(baseTemplate);
		const red = screen.getByLabelText('Red') as HTMLInputElement;

		await user.click(red);
		expect(red.checked).toBe(true);

		red.focus();
		// Enter must target the answered control so getAnswerByElement can resolve it.
		red.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
		view.detectChanges();

		expect(screen.getByTestId('item-size').hasAttribute('hidden')).toBe(false);
	});

	it('advances after answering with a freeform input [old-qst-12]', async () => {
		const freeformTemplate = `
			<form brnQuestionnaire [items]="items" defaultItem="notes" data-testid="form">
				<fieldset brnQuestionnaireItem name="notes" required data-testid="item-notes">
					<legend brnQuestionnaireTitle>Notes</legend>
					<div brnQuestionnaireChoices>
						<label brnQuestionnaireChoice value="none">
							<input brnQuestionnaireChoiceInput />
							<span brnQuestionnaireChoiceLabel>None</span>
						</label>
						<input brnQuestionnaireInput aria-label="Custom note" data-testid="note-input" />
					</div>
					<p brnQuestionnaireError data-testid="error-notes"></p>
				</fieldset>
				<fieldset brnQuestionnaireItem name="done" required data-testid="item-done">
					<legend brnQuestionnaireTitle>Done</legend>
					<div brnQuestionnaireChoices>
						<label brnQuestionnaireChoice value="yes">
							<input brnQuestionnaireChoiceInput />
							<span brnQuestionnaireChoiceLabel>Yes</span>
						</label>
					</div>
				</fieldset>
				<button brnQuestionnaireNext data-testid="next">Next</button>
			</form>
		`;

		const { user } = await setup(freeformTemplate, {
			items: [
				{ name: 'notes', required: true, choices: [{ value: 'none' }] },
				{ name: 'done', required: true, choices: [{ value: 'yes' }] },
			],
		});

		await user.click(screen.getByTestId('next'));
		expect(screen.getByTestId('item-notes').hasAttribute('hidden')).toBe(false);
		expect(screen.getByTestId('error-notes').hasAttribute('hidden')).toBe(false);

		await user.type(screen.getByTestId('note-input'), 'Ship it');
		await user.click(screen.getByTestId('next'));

		expect(screen.getByTestId('item-done').hasAttribute('hidden')).toBe(false);
	});
});
