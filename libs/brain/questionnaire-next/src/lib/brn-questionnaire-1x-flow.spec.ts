import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { BrnQuestionnaireImports } from '../index';
import { baseTemplate, setup } from './brn-questionnaire-1x-fixture.test';

describe('BrnQuestionnaire', () => {
	it('honors external invalid state on an item [old-qst-13]', async () => {
		const invalidTemplate = `
			<form brnQuestionnaire [items]="items" defaultItem="color">
				<fieldset brnQuestionnaireItem name="color" required [itemInvalid]="forceInvalid" data-testid="item-color">
					<legend brnQuestionnaireTitle>Color</legend>
					<div brnQuestionnaireChoices>
						<label brnQuestionnaireChoice value="red">
							<input brnQuestionnaireChoiceInput />
							<span brnQuestionnaireChoiceLabel>Red</span>
						</label>
					</div>
					<p brnQuestionnaireError data-testid="error-color"></p>
				</fieldset>
			</form>
		`;

		const { view } = await setup(invalidTemplate, {
			items: [{ name: 'color', required: true, choices: [{ value: 'red' }] }],
			forceInvalid: true,
		});

		expect(screen.getByTestId('error-color').hasAttribute('hidden')).toBe(false);
		expect(screen.getByTestId('item-color').getAttribute('aria-invalid')).toBe('true');

		view.rerender({
			componentProperties: {
				items: [{ name: 'color', required: true, choices: [{ value: 'red' }] }],
				forceInvalid: false,
			},
		});
		view.detectChanges();

		expect(screen.getByTestId('error-color').hasAttribute('hidden')).toBe(true);
	});

	it('exposes progress state for the active question [old-qst-14]', async () => {
		const { user } = await setup(baseTemplate);
		const progress = screen.getByTestId('progress');

		expect(progress.getAttribute('role')).toBe('progressbar');
		expect(progress.getAttribute('aria-label')).toBe('Questionnaire progress');
		expect(progress.getAttribute('aria-valuenow')).toBe('1');
		expect(progress.getAttribute('aria-valuemax')).toBe('3');
		expect(progress.getAttribute('aria-valuetext')).toBe('Question 1 of 3');

		await user.click(screen.getByLabelText('Red'));
		await user.click(screen.getByTestId('next'));

		expect(progress.getAttribute('aria-valuenow')).toBe('2');
		expect(progress.getAttribute('aria-valuetext')).toBe('Question 2 of 3');
	});

	it('formats progress copy from aria-label and valueText [old-qst-15]', async () => {
		const { user } = await setup(
			baseTemplate.replace(
				'<div brnQuestionnaireProgress data-testid="progress"></div>',
				'<div brnQuestionnaireProgress aria-label="Fortschritt" valueText="Frage %current von %total" data-testid="progress"></div>',
			),
		);
		const progress = screen.getByTestId('progress');

		expect(progress.getAttribute('aria-label')).toBe('Fortschritt');
		expect(progress.getAttribute('aria-valuetext')).toBe('Frage 1 von 3');

		await user.click(screen.getByLabelText('Red'));
		await user.click(screen.getByTestId('next'));

		expect(progress.getAttribute('aria-valuetext')).toBe('Frage 2 von 3');
	});

	it('does not warn when every defined item is rendered [old-qst-16]', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

		try {
			await setup(baseTemplate);
			await Promise.resolve();

			expect(warn).not.toHaveBeenCalled();
		} finally {
			warn.mockRestore();
		}
	});

	it('recovers when the active definition has no rendered item [old-qst-17]', async () => {
		const view = await render(
			`
			<form brnQuestionnaire [items]="items" defaultItem="missing" data-testid="form">
				<fieldset brnQuestionnaireItem name="color" required data-testid="item-color">
					<legend brnQuestionnaireTitle>Color</legend>
					<div brnQuestionnaireChoices>
						<label brnQuestionnaireChoice value="red">
							<input brnQuestionnaireChoiceInput />
							<span brnQuestionnaireChoiceLabel>Red</span>
						</label>
					</div>
				</fieldset>
				<button type="button" brnQuestionnaireNext data-testid="next">Next</button>
			</form>
			`,
			{
				imports: [...BrnQuestionnaireImports],
				componentProperties: {
					items: [
						{ name: 'missing', required: true, choices: [{ value: 'x' }] },
						{ name: 'color', required: true, choices: [{ value: 'red' }] },
					],
				},
			},
		);
		view.detectChanges();

		expect(screen.getByTestId('item-color').hidden).toBe(false);
		expect(screen.getByTestId('next')).not.toBeDisabled();
	});

	it('supports controlled item binding [old-qst-18]', async () => {
		const view = await render(
			`
			<form brnQuestionnaire [items]="items" [(item)]="active">
				<fieldset brnQuestionnaireItem name="color" required>
					<legend brnQuestionnaireTitle>Color</legend>
					<div brnQuestionnaireChoices>
						<label brnQuestionnaireChoice value="red">
							<input brnQuestionnaireChoiceInput />
							<span brnQuestionnaireChoiceLabel>Red</span>
						</label>
					</div>
				</fieldset>
				<fieldset brnQuestionnaireItem name="size">
					<legend brnQuestionnaireTitle>Size</legend>
					<div brnQuestionnaireChoices>
						<label brnQuestionnaireChoice value="s">
							<input brnQuestionnaireChoiceInput />
							<span brnQuestionnaireChoiceLabel>S</span>
						</label>
					</div>
				</fieldset>
				<button type="button" data-testid="jump" (click)="active = 'size'">Jump</button>
			</form>
			`,
			{
				imports: [...BrnQuestionnaireImports],
				componentProperties: {
					active: 'color' as string | null,
					items: [
						{ name: 'color', required: true, choices: [{ value: 'red' }] },
						{ name: 'size', choices: [{ value: 's' }] },
					],
				},
			},
		);
		view.detectChanges();
		const user = userEvent.setup();

		await user.click(screen.getByTestId('jump'));
		view.detectChanges();

		expect(screen.getByText('Size').closest('fieldset')?.hasAttribute('hidden')).toBe(false);
	});

	it('excludes disabled items from navigation [old-qst-19]', async () => {
		const view = await render(
			`
			<form brnQuestionnaire [items]="items" defaultItem="a">
				<fieldset brnQuestionnaireItem name="a" required>
					<legend brnQuestionnaireTitle>A</legend>
					<div brnQuestionnaireChoices>
						<label brnQuestionnaireChoice value="1">
							<input brnQuestionnaireChoiceInput />
							<span brnQuestionnaireChoiceLabel>One</span>
						</label>
					</div>
				</fieldset>
				<fieldset brnQuestionnaireItem name="b" disabled>
					<legend brnQuestionnaireTitle>B</legend>
					<div brnQuestionnaireChoices>
						<label brnQuestionnaireChoice value="2">
							<input brnQuestionnaireChoiceInput />
							<span brnQuestionnaireChoiceLabel>Two</span>
						</label>
					</div>
				</fieldset>
				<fieldset brnQuestionnaireItem name="c" required>
					<legend brnQuestionnaireTitle>C</legend>
					<div brnQuestionnaireChoices>
						<label brnQuestionnaireChoice value="3">
							<input brnQuestionnaireChoiceInput />
							<span brnQuestionnaireChoiceLabel>Three</span>
						</label>
					</div>
				</fieldset>
				<button brnQuestionnaireNext data-testid="next">Next</button>
				<button brnQuestionnaireSubmit data-testid="submit">Submit</button>
			</form>
			`,
			{
				imports: [...BrnQuestionnaireImports],
				componentProperties: {
					items: [
						{ name: 'a', required: true, choices: [{ value: '1' }] },
						{ name: 'b', disabled: true, choices: [{ value: '2' }] },
						{ name: 'c', required: true, choices: [{ value: '3' }] },
					],
				},
			},
		);
		view.detectChanges();
		const user = userEvent.setup();

		await user.click(screen.getByLabelText('One'));
		await user.click(screen.getByTestId('next'));

		expect(screen.getByText('C').closest('fieldset')?.hasAttribute('hidden')).toBe(false);
		expect(screen.getByTestId('submit').hasAttribute('hidden')).toBe(false);
	});

	it('resets answers and returns to the default item [old-qst-20]', async () => {
		const { user, view } = await setup(baseTemplate);

		await user.click(screen.getByLabelText('Red'));
		await user.click(screen.getByTestId('next'));
		expect(screen.getByTestId('item-size').hasAttribute('hidden')).toBe(false);

		await user.click(screen.getByTestId('reset'));
		view.detectChanges();

		expect(screen.getByTestId('item-color').hasAttribute('hidden')).toBe(false);
		expect((screen.getByLabelText('Red') as HTMLInputElement).checked).toBe(false);
	});

	it('assigns letter shortcuts from DOM order when items omit choices [old-qst-21]', async () => {
		const template = `
			<form brnQuestionnaire [items]="items" defaultItem="color" shortcuts="letters" shortcutsWithoutChoices data-testid="form">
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

		const { view } = await setup(template, {
			items: [{ name: 'color', required: true }],
		});
		const form = screen.getByTestId('form');
		const blue = screen.getByLabelText('Blue') as HTMLInputElement;

		form.dispatchEvent(new KeyboardEvent('keydown', { key: 'b', bubbles: true, cancelable: true }));
		view.detectChanges();

		expect(blue.checked).toBe(true);
	});
});
