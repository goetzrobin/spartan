import { computed } from '@angular/core';
import type { BrnQuestionnaireProgram } from './brn-questionnaire-program';
import {
	brnQuestionnaireActiveRequired,
	brnQuestionnaireActiveStatus,
	brnQuestionnairePosition,
} from './model/brn-questionnaire-views';

export function brnQuestionnaireButtonViews(program: BrnQuestionnaireProgram) {
	const position = computed(() => brnQuestionnairePosition(program.data(), program.context()));
	return {
		position,
		status: computed(() => brnQuestionnaireActiveStatus(program.data(), program.context())),
		required: computed(() => brnQuestionnaireActiveRequired(program.data(), program.context())),
	};
}
