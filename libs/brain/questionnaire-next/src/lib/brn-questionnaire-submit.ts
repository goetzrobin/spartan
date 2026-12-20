import { booleanAttribute, computed, Directive, input } from '@angular/core';
import { brnQuestionnaireButtonViews } from './brn-questionnaire-button-views';
import { brnQuestionnaireParent } from './brn-questionnaire-program';

@Directive({
	selector: 'button[brnQuestionnaireSubmit]',
	exportAs: 'brnQuestionnaireSubmit',
	host: {
		type: 'submit',
		'[attr.aria-hidden]': '!visible() || null',
		'[attr.hidden]': '!visible() || null',
		'[attr.inert]': '!visible() || null',
		'[attr.data-visible]': 'visible() ? "" : null',
		'[attr.data-hidden]': 'visible() ? null : ""',
		'[attr.data-status]': 'status()',
		'[attr.tabindex]': 'visible() ? null : -1',
		'[attr.disabled]': 'disabled() || null',
		'[attr.aria-keyshortcuts]': 'shortcut()',
		'[attr.data-shortcut]': 'shortcut()',
	},
})
export class BrnQuestionnaireSubmit {
	private readonly _views = brnQuestionnaireButtonViews(brnQuestionnaireParent());

	public readonly disabled = input<boolean, unknown>(false, {
		transform: (value: unknown) => value !== undefined && value !== null && booleanAttribute(value),
	});

	public readonly visible = computed(() => this._views.visible().submit);
	public readonly status = this._views.status;
	public readonly shortcut = computed(() => (this.visible() && !this.disabled() ? 'Enter' : null));
}
