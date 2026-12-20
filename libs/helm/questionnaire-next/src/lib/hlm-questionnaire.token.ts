import type { Provider } from '@angular/core';
import { brnConfig } from '@spartan-ng/brain/core';
import { type BrnQuestionnaireConfig, provideBrnQuestionnaireConfigLayer } from '@spartan-ng/brain/questionnaire-next';

export type HlmQuestionnaireConfig = Partial<BrnQuestionnaireConfig>;

const HLM_QUESTIONNAIRE_DEFAULTS: HlmQuestionnaireConfig = {};

const questionnaireConfig = brnConfig<HlmQuestionnaireConfig>('HlmQuestionnaireNextConfig', HLM_QUESTIONNAIRE_DEFAULTS);

export function provideHlmQuestionnaireConfig(config: HlmQuestionnaireConfig): Provider {
	return questionnaireConfig.provide(config);
}

export function provideHlmQuestionnaireConfigLayer(): Provider {
	return provideBrnQuestionnaireConfigLayer(questionnaireConfig.injectLayer);
}
