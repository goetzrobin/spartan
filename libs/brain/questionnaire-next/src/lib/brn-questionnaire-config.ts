import type { Provider } from '@angular/core';
import { type BrnConfigLayer, brnLayeredConfig } from '@spartan-ng/brain/core';

export interface BrnQuestionnaireConfig {
	readonly initialNavigation: boolean;
	readonly shortcutsWithoutChoices: boolean;
	readonly itemNameAttribute: boolean;
}

export const BRN_QUESTIONNAIRE_DEFAULTS: BrnQuestionnaireConfig = {
	initialNavigation: false,
	shortcutsWithoutChoices: false,
	itemNameAttribute: false,
};

const questionnaireConfig = brnLayeredConfig<BrnQuestionnaireConfig>(
	'BrnQuestionnaireConfig',
	BRN_QUESTIONNAIRE_DEFAULTS,
);

export function provideBrnQuestionnaireConfig(config: Partial<BrnQuestionnaireConfig>): Provider {
	return questionnaireConfig.provide(config);
}

export function provideBrnQuestionnaireConfigLayer(layer: () => BrnConfigLayer<BrnQuestionnaireConfig>): Provider {
	return questionnaireConfig.provideLayer(layer);
}

export function injectBrnQuestionnaireConfig(): BrnQuestionnaireConfig {
	return questionnaireConfig.inject();
}
