import { Directive } from '@angular/core';
import { brnQuestionnaireChoiceParent } from './brn-questionnaire-token';

@Directive({
	selector: '[brnQuestionnaireChoiceShortcut]',
	exportAs: 'brnQuestionnaireChoiceShortcut',
	host: {
		'aria-hidden': 'true',
		'[attr.hidden]': '_choice.shortcut() === null || null',
		'[attr.data-shortcut]': '_choice.shortcut()',
	},
})
export class BrnQuestionnaireChoiceShortcut {
	protected readonly _choice = brnQuestionnaireChoiceParent();
}
