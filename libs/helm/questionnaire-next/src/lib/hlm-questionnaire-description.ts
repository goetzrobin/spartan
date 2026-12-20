import { Directive } from '@angular/core';
import { BrnQuestionnaireDescription } from '@spartan-ng/brain/questionnaire-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmQuestionnaireDescription]',
	exportAs: 'hlmQuestionnaireDescription',
	hostDirectives: [
		{
			directive: BrnQuestionnaireDescription,
			inputs: ['id'],
		},
	],
	host: {
		'data-slot': 'questionnaire-description',
	},
})
export class HlmQuestionnaireDescription {
	constructor() {
		classes(() => 'spartan-questionnaire-description text-muted-foreground text-pretty');
	}
}
