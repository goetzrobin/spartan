import { computed, Directive, inject, input } from '@angular/core';
import { BrnIds, brnOptional, type BrnUnset } from '@spartan-ng/brain/core';

@Directive({
	selector: '[brnQuestionnaireDescription]',
	exportAs: 'brnQuestionnaireDescription',
	host: {
		'[attr.id]': 'descriptionId()',
	},
})
export class BrnQuestionnaireDescription {
	private readonly _generatedId = inject(BrnIds).next('brn-questionnaire-description-');

	public readonly id = input<string | undefined, BrnUnset<string>>(undefined, { transform: brnOptional });
	public readonly descriptionId = computed(() => this.id() ?? this._generatedId);
}
