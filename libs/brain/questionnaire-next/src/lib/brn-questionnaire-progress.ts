import { computed, Directive, input } from '@angular/core';
import type { BrnUnset } from '@spartan-ng/brain/core';
import { brnQuestionnaireParent } from './brn-questionnaire-program';
import { brnQuestionnaireFormatProgress } from './model/brn-questionnaire-keys';
import { brnQuestionnairePosition } from './model/brn-questionnaire-views';

const LABEL = 'Questionnaire progress';
const VALUE_TEXT = 'Question %current of %total';

@Directive({
	selector: '[brnQuestionnaireProgress]',
	exportAs: 'brnQuestionnaireProgress',
	host: {
		role: 'progressbar',
		'aria-live': 'polite',
		'[attr.aria-label]': 'ariaLabel()',
		'[attr.aria-valuemax]': 'total() || null',
		'[attr.aria-valuemin]': 'total() ? 1 : null',
		'[attr.aria-valuenow]': 'total() ? current() : null',
		'[attr.aria-valuetext]': 'label()',
		'[attr.data-first]': 'first() ? "" : null',
		'[attr.data-last]': 'last() ? "" : null',
	},
})
export class BrnQuestionnaireProgress {
	private readonly _program = brnQuestionnaireParent();

	public readonly ariaLabel = input<string, BrnUnset<string>>(LABEL, {
		alias: 'aria-label',
		transform: (value: BrnUnset<string>) => value ?? LABEL,
	});
	public readonly valueText = input<string, BrnUnset<string>>(VALUE_TEXT, {
		transform: (value: BrnUnset<string>) => value ?? VALUE_TEXT,
	});

	private readonly _position = computed(() => brnQuestionnairePosition(this._program.data(), this._program.context()));
	public readonly total = computed(() => this._position().total);
	public readonly current = computed(() => this._position().current);
	public readonly first = computed(() => this._position().first);
	public readonly last = computed(() => this._position().last);
	public readonly label = computed(() =>
		brnQuestionnaireFormatProgress(this.valueText(), this.current(), this.total()),
	);
	public readonly segments = computed(() => Array.from({ length: this.total() }, (_, index) => index < this.current()));
}
