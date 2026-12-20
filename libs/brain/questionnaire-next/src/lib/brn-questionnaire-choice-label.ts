import { Directive } from '@angular/core';
import { brnQuestionnaireChoiceParent } from './brn-questionnaire-token';

@Directive({
	selector: '[brnQuestionnaireChoiceLabel]',
	exportAs: 'brnQuestionnaireChoiceLabel',
})
export class BrnQuestionnaireChoiceLabel {
	protected readonly _choice = brnQuestionnaireChoiceParent();
}
