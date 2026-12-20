import { Directive } from '@angular/core';
import { brnQuestionnaireChoiceParent } from './brn-questionnaire-token';

@Directive({
	selector: '[brnQuestionnaireChoiceShortcut]',
	exportAs: 'brnQuestionnaireChoiceShortcut',
	host: {
		'aria-hidden': 'true',
		'[attr.hidden]': '_choice.shortcut() === null || null',
	},
})
export class BrnQuestionnaireChoiceShortcut {
	protected readonly _choice = brnQuestionnaireChoiceParent();
}
