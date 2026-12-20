import { computed } from '@angular/core';
import type { BrnQuestionnaireProgram } from './brn-questionnaire-program';
import { brnQuestionnaireActiveStatus, brnQuestionnaireButtons } from './model/brn-questionnaire-views';

export function brnQuestionnaireButtonViews(program: BrnQuestionnaireProgram) {
	return {
		visible: computed(() => brnQuestionnaireButtons(program.data(), program.context())),
		status: computed(() => brnQuestionnaireActiveStatus(program.data(), program.context())),
	};
}
