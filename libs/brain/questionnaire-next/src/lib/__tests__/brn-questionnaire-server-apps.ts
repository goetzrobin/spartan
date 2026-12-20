import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { BrnQuestionnaireImports } from '../../index';
import type { BrnQuestionnaireItemDefinition } from '../model/brn-questionnaire-model';

export const ITEMS: readonly BrnQuestionnaireItemDefinition[] = [
	{
		choices: [{ value: 'delegation' }, { disabled: true, value: 'automatic' }, { value: 'questions' }],
		name: 'scope',
		required: true,
	},
	{ choices: [{ value: 'ignored' }], disabled: true, name: 'disabled' },
	{ choices: [{ value: 'focused' }, { value: 'complete' }], name: 'detail' },
];

const choice = (value: string, extra = '') => `
	<label brnQuestionnaireChoice data-testid="choice-${value}" value="${value}" ${extra}>
		<input brnQuestionnaireChoiceInput data-testid="input-${value}" />
		<span brnQuestionnaireChoiceLabel>${value}</span>
		<span brnQuestionnaireChoiceShortcut data-testid="shortcut-${value}"></span>
	</label>
`;

const TEST_QUESTIONNAIRE = `
	<form brnQuestionnaire data-testid="root" [defaultItem]="defaultItem" [item]="item()" [items]="items" shortcuts="letters">
		<div brnQuestionnaireProgress #progress="brnQuestionnaireProgress" data-testid="progress">{{ progress.label() }}</div>
		<fieldset brnQuestionnaireItem data-testid="scope" name="scope" required>
			<legend brnQuestionnaireTitle>Choose the scope</legend>
			${choice('delegation')}
			${choice('automatic', 'disabled')}
			${choice('questions')}
		</fieldset>
		<fieldset brnQuestionnaireItem data-testid="disabled" disabled name="disabled">
			<legend brnQuestionnaireTitle>Disabled question</legend>
			${choice('ignored')}
		</fieldset>
		<fieldset brnQuestionnaireItem data-testid="detail" name="detail">
			<legend brnQuestionnaireTitle>Choose the detail</legend>
			${choice('focused')}
			${choice('complete')}
		</fieldset>
		<button brnQuestionnairePrevious data-testid="previous">Previous</button>
		<button brnQuestionnaireSkip data-testid="skip">Skip</button>
		<button brnQuestionnaireNext data-testid="next">Next</button>
		<button brnQuestionnaireSubmit data-testid="submit">Submit</button>
	</form>
`;

@Component({
	selector: 'brn-questionnaire-default-app',
	imports: [BrnQuestionnaireImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: TEST_QUESTIONNAIRE,
})
export class BrnQuestionnaireDefaultApp {
	public readonly items = ITEMS;
	public readonly defaultItem: string | undefined = undefined;
	public readonly item = signal<string | undefined>(undefined);
}

@Component({
	selector: 'brn-questionnaire-detail-app',
	imports: [BrnQuestionnaireImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: TEST_QUESTIONNAIRE,
})
export class BrnQuestionnaireDetailApp {
	public readonly items = ITEMS;
	public readonly defaultItem = 'detail';
	public readonly item = signal<string | undefined>(undefined);
}

@Component({
	selector: 'brn-questionnaire-controlled-app',
	imports: [BrnQuestionnaireImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: TEST_QUESTIONNAIRE,
})
export class BrnQuestionnaireControlledApp {
	public readonly items = ITEMS;
	public readonly defaultItem: string | undefined = undefined;
	public readonly item = signal<string | undefined>('detail');
}

@Component({
	selector: 'brn-questionnaire-missing-app',
	imports: [BrnQuestionnaireImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: TEST_QUESTIONNAIRE,
})
export class BrnQuestionnaireMissingApp {
	public readonly items = ITEMS;
	public readonly defaultItem = 'missing';
	public readonly item = signal<string | undefined>(undefined);
}

@Component({
	selector: 'brn-questionnaire-disabled-default-app',
	imports: [BrnQuestionnaireImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: TEST_QUESTIONNAIRE,
})
export class BrnQuestionnaireDisabledDefaultApp {
	public readonly items = ITEMS;
	public readonly defaultItem = 'disabled';
	public readonly item = signal<string | undefined>(undefined);
}

@Component({
	selector: 'brn-questionnaire-numeric-app',
	imports: [BrnQuestionnaireImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form brnQuestionnaire [items]="items" shortcuts="numbers">
			<fieldset brnQuestionnaireItem name="numeric">
				<legend brnQuestionnaireTitle>Choose a number</legend>
				@for (choice of choices; track choice.value) {
					<label brnQuestionnaireChoice [attr.data-testid]="'choice-' + choice.value" [value]="choice.value">
						<input brnQuestionnaireChoiceInput />
						<span brnQuestionnaireChoiceLabel>{{ choice.value }}</span>
					</label>
				}
			</fieldset>
		</form>
	`,
})
export class BrnQuestionnaireNumericApp {
	public readonly choices = Array.from({ length: 10 }, (_, index) => ({ value: `choice-${index + 1}` }));
	public readonly items: readonly BrnQuestionnaireItemDefinition[] = [{ choices: this.choices, name: 'numeric' }];
}

@Component({
	selector: 'brn-questionnaire-input-app',
	imports: [BrnQuestionnaireImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form brnQuestionnaire [items]="items">
			<div brnQuestionnaireProgress #progress="brnQuestionnaireProgress" data-testid="progress">
				{{ progress.label() }}
			</div>
			<fieldset brnQuestionnaireItem data-testid="input" name="input">
				<legend brnQuestionnaireTitle>Describe the result</legend>
				<input brnQuestionnaireInput data-testid="input-control" aria-label="Result" />
			</fieldset>
			<button brnQuestionnaireSubmit data-testid="submit">Submit</button>
		</form>
	`,
})
export class BrnQuestionnaireInputApp {
	public readonly items: readonly BrnQuestionnaireItemDefinition[] = [{ name: 'input' }];
}

@Component({
	selector: 'brn-questionnaire-middle-app',
	imports: [BrnQuestionnaireImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form brnQuestionnaire defaultItem="middle" [items]="items">
			<div brnQuestionnaireProgress #progress="brnQuestionnaireProgress" data-testid="progress">
				{{ progress.label() }}
			</div>
			@for (definition of items; track definition.name) {
				<fieldset brnQuestionnaireItem [attr.data-testid]="definition.name" [name]="definition.name">
					<legend brnQuestionnaireTitle>{{ definition.name }}</legend>
				</fieldset>
			}
			<button brnQuestionnairePrevious data-testid="previous">Previous</button>
			<button brnQuestionnaireNext data-testid="next">Next</button>
			<button brnQuestionnaireSubmit data-testid="submit">Submit</button>
		</form>
	`,
})
export class BrnQuestionnaireMiddleApp {
	public readonly items: readonly BrnQuestionnaireItemDefinition[] = [
		{ name: 'first' },
		{ name: 'middle' },
		{ name: 'last' },
	];
}

const DEFAULT_CHECKED_TEMPLATE = `
		<form brnQuestionnaire [items]="items">
			<fieldset brnQuestionnaireItem name="answer">
				<legend brnQuestionnaireTitle>Answer</legend>
				${choice('default', 'defaultChecked')}
			</fieldset>
		</form>
	`;

@Component({
	selector: 'brn-questionnaire-default-checked-app',
	imports: [BrnQuestionnaireImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: DEFAULT_CHECKED_TEMPLATE,
})
export class BrnQuestionnaireDefaultCheckedApp {
	public readonly items: readonly BrnQuestionnaireItemDefinition[] = [
		{ choices: [{ value: 'default' }], name: 'answer' },
	];
}
