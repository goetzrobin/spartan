import { render } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { BrnQuestionnaireImports } from '../index';
import type { BrnQuestionnaireItemDefinition } from './model/brn-questionnaire-model';

export const items: readonly BrnQuestionnaireItemDefinition[] = [
	{
		name: 'color',
		required: true,
		choices: [{ value: 'red' }, { value: 'blue' }],
	},
	{
		name: 'size',
		required: false,
		choices: [{ value: 's' }, { value: 'm' }],
	},
	{
		name: 'finish',
		required: true,
		choices: [{ value: 'matte' }, { value: 'gloss' }],
	},
];

export interface HostProperties {
	readonly items: readonly BrnQuestionnaireItemDefinition[];
	readonly forceInvalid?: boolean;
}

export async function setup(template: string, componentProperties: Partial<HostProperties> = {}) {
	const properties: HostProperties = { items, ...componentProperties };
	const view = await render(template, {
		imports: [...BrnQuestionnaireImports],
		componentProperties: properties,
	});
	view.detectChanges();
	return { user: userEvent.setup(), view };
}

export const baseTemplate = `
		<form
			brnQuestionnaire
			[items]="items"
			defaultItem="color"
			shortcuts="letters"
			data-testid="form"
			(submit)="$event.preventDefault()"
		>
			<div brnQuestionnaireProgress data-testid="progress"></div>

			<fieldset brnQuestionnaireItem name="color" required data-testid="item-color">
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
				<p brnQuestionnaireError data-testid="error-color"></p>
			</fieldset>

			<fieldset brnQuestionnaireItem name="size" data-testid="item-size">
				<legend brnQuestionnaireTitle>Size</legend>
				<div brnQuestionnaireChoices>
					<label brnQuestionnaireChoice value="s">
						<input brnQuestionnaireChoiceInput />
						<span brnQuestionnaireChoiceLabel>S</span>
					</label>
					<label brnQuestionnaireChoice value="m">
						<input brnQuestionnaireChoiceInput />
						<span brnQuestionnaireChoiceLabel>M</span>
					</label>
				</div>
			</fieldset>

			<fieldset brnQuestionnaireItem name="finish" required data-testid="item-finish">
				<legend brnQuestionnaireTitle>Finish</legend>
				<div brnQuestionnaireChoices>
					<label brnQuestionnaireChoice value="matte">
						<input brnQuestionnaireChoiceInput />
						<span brnQuestionnaireChoiceLabel>Matte</span>
					</label>
					<label brnQuestionnaireChoice value="gloss">
						<input brnQuestionnaireChoiceInput />
						<span brnQuestionnaireChoiceLabel>Gloss</span>
					</label>
				</div>
				<p brnQuestionnaireError data-testid="error-finish"></p>
			</fieldset>

			<button brnQuestionnairePrevious data-testid="previous">Previous</button>
			<button brnQuestionnaireSkip data-testid="skip">Skip</button>
			<button brnQuestionnaireNext data-testid="next">Next</button>
			<button brnQuestionnaireSubmit data-testid="submit">Submit</button>
			<button type="reset" data-testid="reset">Reset</button>
		</form>
`;
