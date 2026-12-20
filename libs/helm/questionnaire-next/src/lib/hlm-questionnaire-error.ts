import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { BrnQuestionnaireError } from '@spartan-ng/brain/questionnaire-next';
import { classes } from '@spartan-ng/helm/utils';

@Component({
	selector: '[hlmQuestionnaireError],[hlm-questionnaire-error]',
	exportAs: 'hlmQuestionnaireError',
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [
		{
			directive: BrnQuestionnaireError,
			inputs: ['id', 'requiredMessage', 'optionalMessage'],
		},
	],
	host: {
		'data-slot': 'questionnaire-error',
	},
	template: `
		{{ message() ?? _error.defaultMessage() }}
	`,
})
export class HlmQuestionnaireError {
	protected readonly _error = inject(BrnQuestionnaireError);

	public readonly message = input<string | undefined>(undefined);

	constructor() {
		classes(() => 'spartan-questionnaire-error text-destructive');
	}
}
