import { ChangeDetectionStrategy, Component, type Provider, signal, viewChild } from '@angular/core';
import { form, FormField, FormRoot } from '@angular/forms/signals';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { BrnQuestionnaireImports, provideBrnQuestionnaireConfig } from '../index';
import { brnQuestionnaireTextEntry } from './brn-questionnaire-dom';
import { BrnQuestionnaireItem } from './brn-questionnaire-item';

describe('BrnQuestionnaireItem ControlValueAccessor', () => {
	@Component({
		imports: [...BrnQuestionnaireImports],
		changeDetection: ChangeDetectionStrategy.OnPush,
		template: `
			<form brnQuestionnaire [items]="items" defaultItem="color">
				<fieldset brnQuestionnaireItem name="color" required #colorItem="brnQuestionnaireItem">
					<legend brnQuestionnaireTitle>Color</legend>
					<div brnQuestionnaireChoices>
						<label brnQuestionnaireChoice value="red">
							<input brnQuestionnaireChoiceInput />
							<span brnQuestionnaireChoiceLabel>Red</span>
						</label>
						<label brnQuestionnaireChoice value="blue">
							<input brnQuestionnaireChoiceInput />
							<span brnQuestionnaireChoiceLabel>Blue</span>
						</label>
						<input brnQuestionnaireInput aria-label="Custom color" data-testid="color-input" />
					</div>
				</fieldset>
				<fieldset brnQuestionnaireItem name="tags" multiple #tagsItem="brnQuestionnaireItem">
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
			</form>
		`,
	})
	class QuestionnaireCvaHost {
		public readonly colorItem = viewChild.required<BrnQuestionnaireItem>('colorItem');
		public readonly tagsItem = viewChild.required<BrnQuestionnaireItem>('tagsItem');
		public readonly items = [
			{ name: 'color', required: true, choices: [{ value: 'red' }, { value: 'blue' }] },
			{ name: 'tags', choices: [{ value: 'a' }, { value: 'b' }] },
		];
	}

	async function setupCva() {
		const view = await render(QuestionnaireCvaHost);
		view.detectChanges();
		return { user: userEvent.setup(), view, host: view.fixture.componentInstance };
	}

	it('writes a single-select value onto the matching choice [old-qst-22]', async () => {
		const { view, host } = await setupCva();

		host.colorItem().writeValue('blue');
		view.detectChanges();

		expect((screen.getByLabelText('Blue') as HTMLInputElement).checked).toBe(true);
		expect((screen.getByLabelText('Red') as HTMLInputElement).checked).toBe(false);
	});

	it('emits the selected choice value on change [old-qst-23]', async () => {
		const { user, host } = await setupCva();
		const onChange = vi.fn();
		host.colorItem().registerOnChange(onChange);

		await user.click(screen.getByLabelText('Red'));

		expect(onChange).toHaveBeenCalledWith('red');
	});

	it('writes and emits multiple-select values as arrays [old-qst-24]', async () => {
		const { user, view, host } = await setupCva();
		const onChange = vi.fn();
		host.tagsItem().registerOnChange(onChange);

		host.tagsItem().writeValue(['a', 'b']);
		view.detectChanges();

		expect((screen.getByLabelText('A') as HTMLInputElement).checked).toBe(true);
		expect((screen.getByLabelText('B') as HTMLInputElement).checked).toBe(true);

		await user.click(screen.getByLabelText('A'));
		expect(onChange).toHaveBeenCalledWith(['b']);
	});

	it('writes a freeform value when it does not match a choice [old-qst-25]', async () => {
		const { view, host } = await setupCva();

		host.colorItem().writeValue('periwinkle');
		view.detectChanges();

		expect((screen.getByTestId('color-input') as HTMLInputElement).value).toBe('periwinkle');
		expect((screen.getByLabelText('Red') as HTMLInputElement).checked).toBe(false);
		expect((screen.getByLabelText('Blue') as HTMLInputElement).checked).toBe(false);
	});

	it('emits typed freeform text [old-qst-26]', async () => {
		const { user, host } = await setupCva();
		const onChange = vi.fn();
		host.colorItem().registerOnChange(onChange);

		await user.type(screen.getByTestId('color-input'), 'teal');

		expect(onChange).toHaveBeenLastCalledWith('teal');
	});
});

describe('BrnQuestionnaireItem Signal Forms', () => {
	@Component({
		imports: [...BrnQuestionnaireImports, FormField, FormRoot],
		changeDetection: ChangeDetectionStrategy.OnPush,
		template: `
			<form brnQuestionnaire [formRoot]="form" [items]="items" defaultItem="color">
				<fieldset
					brnQuestionnaireItem
					name="color"
					required
					[formField]="form.color"
					#colorItem="brnQuestionnaireItem"
					data-testid="item-color"
				>
					<legend brnQuestionnaireTitle>Color</legend>
					<div brnQuestionnaireChoices>
						<label brnQuestionnaireChoice value="red">
							<input brnQuestionnaireChoiceInput />
							<span brnQuestionnaireChoiceLabel>Red</span>
						</label>
						<label brnQuestionnaireChoice value="blue">
							<input brnQuestionnaireChoiceInput />
							<span brnQuestionnaireChoiceLabel>Blue</span>
						</label>
					</div>
				</fieldset>
				<fieldset brnQuestionnaireItem name="size" [formField]="form.size" data-testid="item-size">
					<legend brnQuestionnaireTitle>Size</legend>
					<div brnQuestionnaireChoices>
						<label brnQuestionnaireChoice value="s">
							<input brnQuestionnaireChoiceInput />
							<span brnQuestionnaireChoiceLabel>S</span>
						</label>
					</div>
				</fieldset>
				<button brnQuestionnaireNext data-testid="next">Next</button>
			</form>
		`,
	})
	class QuestionnaireFormFieldHost {
		public readonly colorItem = viewChild.required<BrnQuestionnaireItem>('colorItem');
		public readonly items = [
			{ name: 'color', required: true, choices: [{ value: 'red' }, { value: 'blue' }] },
			{ name: 'size', choices: [{ value: 's' }] },
		];

		private readonly _model = signal({
			color: '',
			size: '',
		});

		public readonly form = form(this._model);
	}

	async function setupFormField(providers: Provider[] = []) {
		const view = await render(QuestionnaireFormFieldHost, { providers });
		view.detectChanges();
		return { user: userEvent.setup(), view, host: view.fixture.componentInstance };
	}

	it('keeps the active item visible when bound with [formField] [old-qst-27]', async () => {
		await setupFormField([provideBrnQuestionnaireConfig({ itemNameAttribute: true })]);

		expect(screen.getByTestId('item-color').hasAttribute('hidden')).toBe(false);
		expect(screen.getByTestId('item-size').hasAttribute('hidden')).toBe(true);
		expect(screen.getByTestId('item-color').getAttribute('name')).toBe('color');
	});

	it('keeps the active item visible when bound with [formField], without a name by default', async () => {
		await setupFormField();

		expect(screen.getByTestId('item-color').hasAttribute('hidden')).toBe(false);
		expect(screen.getByTestId('item-size').hasAttribute('hidden')).toBe(true);
		expect(screen.getByTestId('item-color').hasAttribute('name')).toBe(false);
	});

	it('writes the selected choice into the signal model [old-qst-28]', async () => {
		const { user, host } = await setupFormField();

		await user.click(screen.getByLabelText('Red'));

		expect(host.form.color().value()).toBe('red');
	});

	it('does not hide the active item when the form control is disabled [old-qst-29]', async () => {
		const { view, host } = await setupFormField();

		host.colorItem().setDisabledState(true);
		view.detectChanges();

		expect(screen.getByTestId('item-color').hasAttribute('hidden')).toBe(false);
	});
});

describe('brn-questionnaire dom helpers', () => {
	it('treats text controls as text-entry targets [old-qst-33]', () => {
		const input = document.createElement('input');
		input.type = 'text';
		expect(brnQuestionnaireTextEntry(input)).toBe(true);

		const radio = document.createElement('input');
		radio.type = 'radio';
		expect(brnQuestionnaireTextEntry(radio)).toBe(false);

		expect(brnQuestionnaireTextEntry(document.createElement('select'))).toBe(true);
	});
});
