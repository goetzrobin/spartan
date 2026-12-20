import { computed, Directive } from '@angular/core';
import { brnQuestionnaireParent } from './brn-questionnaire-program';
import { brnQuestionnaireItemParent } from './brn-questionnaire-token';

@Directive({
	selector: '[brnQuestionnaireChoices]',
	exportAs: 'brnQuestionnaireChoices',
	host: {
		'[attr.data-shortcuts]': 'shortcuts()',
	},
})
export class BrnQuestionnaireChoices {
	private readonly _program = brnQuestionnaireParent();
	protected readonly _item = brnQuestionnaireItemParent();
	public readonly shortcuts = computed(() => this._program.context().shortcuts);
}
