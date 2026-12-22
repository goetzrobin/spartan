import { Directive } from '@angular/core';
import { BrnQuestionnaire } from '@spartan-ng/brain/questionnaire-next';
import { classes } from '@spartan-ng/helm/utils';
import { provideHlmQuestionnaireConfigLayer } from './hlm-questionnaire.token';

@Directive({
	selector: 'form[hlmQuestionnaire]',
	exportAs: 'hlmQuestionnaire',
	providers: [provideHlmQuestionnaireConfigLayer()],
	hostDirectives: [
		{
			directive: BrnQuestionnaire,
			inputs: [
				'id',
				'items',
				'defaultItem',
				'item',
				'shortcuts',
				'noValidate',
				'initialNavigation',
				'shortcutsWithoutChoices',
			],
			outputs: ['itemChange'],
		},
	],
	host: {
		'data-slot': 'questionnaire',
	},
})
export class HlmQuestionnaire {
	constructor() {
		classes(() => 'spartan-questionnaire flex w-full min-w-0 flex-col');
	}
}
