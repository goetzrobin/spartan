import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { BrnQuestionnaireImports } from '../../index';
import type { BrnQuestionnaireItemDefinition } from '../model/brn-questionnaire-model';
import { ITEMS } from './brn-questionnaire-server-apps';

const choice = (value: string, extra = '') => `
	<label brnQuestionnaireChoice data-testid="choice-${value}" value="${value}" ${extra}>
		<input brnQuestionnaireChoiceInput data-testid="input-${value}" />
		<span brnQuestionnaireChoiceLabel>${value}</span>
		<span brnQuestionnaireChoiceShortcut data-testid="shortcut-${value}"></span>
	</label>
`;

const ORDER_TEMPLATE = `
		<form brnQuestionnaire [items]="items" shortcuts="letters">
			<fieldset brnQuestionnaireItem data-testid="order" name="order">${choice('first')} ${choice('second')}</fieldset>
		</form>
	`;

const METADATA_TEMPLATE = `
		<form brnQuestionnaire [items]="items">
			<fieldset brnQuestionnaireItem name="answer">${choice('fixed')}</fieldset>
		</form>
	`;

const DUPLICATES_TEMPLATE = `
		<form brnQuestionnaire [items]="items">
			<fieldset brnQuestionnaireItem name="answer">${choice('fixed')}</fieldset>
		</form>
	`;

const ALIGNED_TEMPLATE = `
		<form brnQuestionnaire [item]="item()" [items]="items">
			<div brnQuestionnaireProgress #progress="brnQuestionnaireProgress" data-testid="progress">
				{{ progress.label() }}
			</div>
			<fieldset brnQuestionnaireItem data-testid="scope" name="scope" required>
				<legend brnQuestionnaireTitle>Scope</legend>
				${choice('delegation')} ${choice('automatic', 'disabled')} ${choice('questions')}
			</fieldset>
			<fieldset brnQuestionnaireItem data-testid="detail" name="detail">
				<legend brnQuestionnaireTitle>Detail</legend>
				${choice('focused')} ${choice('complete')}
			</fieldset>
		</form>
	`;

const WARNING_TEMPLATE = `
		<form brnQuestionnaire [items]="definitions()" shortcuts="letters">
			<fieldset brnQuestionnaireItem name="answer">${choice('fixed')}</fieldset>
		</form>
	`;

@Component({
	selector: 'brn-questionnaire-order-app',
	imports: [BrnQuestionnaireImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: ORDER_TEMPLATE,
})
export class BrnQuestionnaireOrderApp {
	public readonly items: readonly BrnQuestionnaireItemDefinition[] = [
		{ choices: [{ value: 'second' }, { value: 'first' }], name: 'order' },
	];
}

@Component({
	selector: 'brn-questionnaire-metadata-app',
	imports: [BrnQuestionnaireImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: METADATA_TEMPLATE,
})
export class BrnQuestionnaireMetadataApp {
	public readonly items: readonly BrnQuestionnaireItemDefinition[] = [
		{ choices: [{ disabled: true, value: 'fixed' }], name: 'answer', required: true },
	];
}

@Component({
	selector: 'brn-questionnaire-duplicates-app',
	imports: [BrnQuestionnaireImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: DUPLICATES_TEMPLATE,
})
export class BrnQuestionnaireDuplicatesApp {
	public readonly items: readonly BrnQuestionnaireItemDefinition[] = [
		{ choices: [{ value: 'fixed' }, { value: 'fixed' }], name: 'answer' },
		{ disabled: true, name: 'answer' },
	];
}

@Component({
	selector: 'brn-questionnaire-dynamic-app',
	imports: [BrnQuestionnaireImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form
			brnQuestionnaire
			data-testid="root"
			defaultItem="second"
			[items]="definitions()"
			(itemChange)="itemChanges.push($event)"
		>
			<div brnQuestionnaireProgress #progress="brnQuestionnaireProgress" data-testid="progress">
				{{ progress.label() }}
			</div>
			@for (definition of definitions(); track definition.name) {
				<fieldset
					brnQuestionnaireItem
					[attr.data-testid]="definition.name"
					[disabled]="definition.disabled === true"
					[name]="definition.name"
				>
					<legend brnQuestionnaireTitle>{{ definition.name }}</legend>
				</fieldset>
			}
			<button brnQuestionnairePrevious data-testid="previous">Previous</button>
			<button brnQuestionnaireNext data-testid="next">Next</button>
			<button brnQuestionnaireSubmit data-testid="submit">Submit</button>
		</form>
	`,
})
export class BrnQuestionnaireDynamicApp {
	public readonly itemChanges: string[] = [];
	public readonly definitions = signal<readonly BrnQuestionnaireItemDefinition[]>([
		{ name: 'first' },
		{ name: 'second' },
		{ name: 'third' },
	]);
}

@Component({
	selector: 'brn-questionnaire-aligned-app',
	imports: [BrnQuestionnaireImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: ALIGNED_TEMPLATE,
})
export class BrnQuestionnaireAlignedApp {
	public readonly items = ITEMS;
	public readonly item = signal('scope');
}

@Component({
	selector: 'brn-questionnaire-warning-app',
	imports: [BrnQuestionnaireImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: WARNING_TEMPLATE,
})
export class BrnQuestionnaireWarningApp {
	public readonly includeChoice = signal(true);
	public readonly definitions = computed<readonly BrnQuestionnaireItemDefinition[]>(() => [
		this.includeChoice() ? { choices: [{ value: 'fixed' }], name: 'answer' } : { name: 'answer' },
	]);
}

const OMITTED_TEMPLATE = `
		<form brnQuestionnaire [items]="items" shortcuts="letters">
			<fieldset brnQuestionnaireItem name="answer">
				${choice('fixed')}
				<input brnQuestionnaireInput aria-label="Another answer" />
			</fieldset>
		</form>
	`;

@Component({
	selector: 'brn-questionnaire-omitted-app',
	imports: [BrnQuestionnaireImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: OMITTED_TEMPLATE,
})
export class BrnQuestionnaireOmittedApp {
	public readonly items: readonly BrnQuestionnaireItemDefinition[] = [{ name: 'answer' }];
}
