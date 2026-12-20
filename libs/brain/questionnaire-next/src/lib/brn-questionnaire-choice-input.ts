import { DestroyRef, Directive, ElementRef, inject, type OnInit } from '@angular/core';
import { brnQuestionnaireParent } from './brn-questionnaire-program';
import { type BrnQuestionnaireAnswerRef, brnQuestionnaireChoiceParent } from './brn-questionnaire-token';

@Directive({
	selector: 'input[brnQuestionnaireChoiceInput]',
	exportAs: 'brnQuestionnaireChoiceInput',
	host: {
		'[attr.id]': '_choice.inputId()',
		'[attr.name]': '_choice.inputName()',
		'[attr.type]': '_choice.type()',
		'[attr.value]': '_choice.value()',
		'[attr.checked]': '_choice.defaultCheckedAttribute() ? "" : null',
		'[attr.disabled]': '_choice.disabled() || null',
		'[attr.required]': '_choice.inputRequired() || null',
		'[attr.aria-invalid]': '_choice.invalid() ? "true" : null',
		'[attr.aria-keyshortcuts]': '_choice.inputKeyShortcuts()',
		'[attr.data-checked]': '_choice.checked() ? "" : null',
		'[attr.data-unchecked]': '_choice.checked() ? null : ""',
		'(change)': '_changed($event)',
	},
})
export class BrnQuestionnaireChoiceInput implements OnInit {
	private readonly _program = brnQuestionnaireParent();
	protected readonly _choice = brnQuestionnaireChoiceParent();
	public readonly element = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
	private readonly _ref: BrnQuestionnaireAnswerRef = {
		element: this.element,
		sync: () => undefined,
	};

	protected readonly _teardown = inject(DestroyRef).onDestroy(() => {
		this._program.send({ type: 'control-detached', answer: this._choice.ref });
	});

	public ngOnInit(): void {
		this._program.send({ type: 'control-attached', answer: this._choice.ref, control: this._ref });
	}

	protected _changed(event: Event): void {
		this._choice.changed(event);
		if (event.defaultPrevented) return;
		this._program.send({ type: 'choice-toggled', answer: this._choice.ref, checked: this.element.checked });
	}
}
