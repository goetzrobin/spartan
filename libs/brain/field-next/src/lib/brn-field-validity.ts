import { Directive, inject, TemplateRef, ViewContainerRef } from '@angular/core';
import { BRN_FIELD, type BrnFieldRef } from './brn-field-token';
import { BRN_FIELD_NO_VALIDITY_DATA, brnFieldValidityData } from './model/brn-field-reads';
import type { BrnFieldValidityData } from './model/brn-field-views';

export class BrnFieldValidityContext {
	constructor(private readonly _field: BrnFieldRef | null) {}

	public get $implicit(): BrnFieldValidityData {
		return this._field === null
			? BRN_FIELD_NO_VALIDITY_DATA
			: brnFieldValidityData(this._field.state(), this._field.context());
	}

	public get brnFieldValidity(): BrnFieldValidityData {
		return this.$implicit;
	}
}

@Directive({
	selector: 'ng-template[brnFieldValidity]',
	exportAs: 'brnFieldValidity',
})
export class BrnFieldValidity {
	private readonly _field = inject(BRN_FIELD, { optional: true });
	protected readonly _view = inject(ViewContainerRef).createEmbeddedView(
		inject<TemplateRef<BrnFieldValidityContext>>(TemplateRef),
		new BrnFieldValidityContext(this._field),
	);

	public static ngTemplateContextGuard(
		_directive: BrnFieldValidity,
		context: unknown,
	): context is BrnFieldValidityContext {
		return context instanceof BrnFieldValidityContext;
	}
}
