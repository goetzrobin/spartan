import { Directive } from '@angular/core';
import { brnQuestionnaireItemParent } from './brn-questionnaire-token';

@Directive({
	selector: '[brnQuestionnaireTitle]',
	exportAs: 'brnQuestionnaireTitle',
})
export class BrnQuestionnaireTitle {
	protected readonly _item = brnQuestionnaireItemParent();
}
