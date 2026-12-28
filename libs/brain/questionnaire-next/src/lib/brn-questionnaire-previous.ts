import { booleanAttribute, computed, Directive, input } from '@angular/core';
import { brnDefaultButtonType } from '@spartan-ng/brain/core';
import { brnQuestionnaireButtonViews } from './brn-questionnaire-button-views';
import { brnQuestionnaireParent } from './brn-questionnaire-program';

@Directive({
	selector: 'button[brnQuestionnairePrevious]',
	exportAs: 'brnQuestionnairePrevious',
	host: {
		'[attr.aria-hidden]': '!visible() || null',
		'[attr.hidden]': '!visible() || null',
		'[attr.inert]': '!visible() || null',
		'[attr.data-visible]': 'visible() ? "" : null',
		'[attr.data-hidden]': 'visible() ? null : ""',
		'[attr.data-status]': 'status()',
		'[attr.tabindex]': 'visible() ? null : -1',
		'[attr.disabled]': 'disabled() || null',
		'(click)': '_clicked($event)',
	},
})
export class BrnQuestionnairePrevious {
	private readonly _program = brnQuestionnaireParent();
	private readonly _views = brnQuestionnaireButtonViews(this._program);

	public readonly disabled = input<boolean, unknown>(false, {
		transform: (value: unknown) => value !== undefined && value !== null && booleanAttribute(value),
	});

	public readonly visible = computed(() => this._views.visible().previous);
	public readonly status = this._views.status;

	constructor() {
		brnDefaultButtonType();
	}

	protected _clicked(event: Event): void {
		if (event.defaultPrevented) return;
		this._program.send({ type: 'previous-pressed' });
	}
}
