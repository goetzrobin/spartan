import { computed, Directive, inject, input } from '@angular/core';
import { BrnIds, brnOptional, type BrnUnset } from '@spartan-ng/brain/core';
import { brnQuestionnaireParent } from './brn-questionnaire-program';
import { brnQuestionnaireItemParent } from './brn-questionnaire-token';
import { brnQuestionnaireInvalid } from './model/brn-questionnaire-views';

const REQUIRED_MESSAGE = 'Choose an answer to continue.';
const OPTIONAL_MESSAGE = 'Choose an answer or skip this question.';

@Directive({
	selector: '[brnQuestionnaireError]',
	exportAs: 'brnQuestionnaireError',
	host: {
		'[attr.id]': 'errorId()',
		'[attr.hidden]': '!invalid() || null',
		'[attr.role]': 'invalid() ? "alert" : null',
	},
})
export class BrnQuestionnaireError {
	private readonly _program = brnQuestionnaireParent();
	private readonly _item = brnQuestionnaireItemParent();
	private readonly _generatedId = inject(BrnIds).next('brn-questionnaire-error-');

	public readonly id = input<string | undefined, BrnUnset<string>>(undefined, { transform: brnOptional });
	public readonly requiredMessage = input<string, BrnUnset<string>>(REQUIRED_MESSAGE, {
		transform: (value: BrnUnset<string>) => value ?? REQUIRED_MESSAGE,
	});
	public readonly optionalMessage = input<string, BrnUnset<string>>(OPTIONAL_MESSAGE, {
		transform: (value: BrnUnset<string>) => value ?? OPTIONAL_MESSAGE,
	});

	public readonly errorId = computed(() => this.id() ?? this._generatedId);
	private readonly _entry = computed(() => this._program.entryOf(this._item.ref));
	public readonly invalid = computed(() => {
		const entry = this._entry();
		return entry !== null && brnQuestionnaireInvalid(this._program.data(), entry);
	});
	public readonly defaultMessage = computed(() =>
		this._entry()?.facts.required === true ? this.requiredMessage() : this.optionalMessage(),
	);
}
