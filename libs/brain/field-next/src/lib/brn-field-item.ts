import { booleanAttribute, computed, Directive, forwardRef, inject, input } from '@angular/core';
import { BRN_FIELD_PART_HOST, brnFieldPart } from './brn-field-part';
import {
	BRN_FIELD,
	BRN_FIELD_ITEM,
	BRN_LABELABLE,
	type BrnFieldItemRef,
	type BrnLabelableRef,
} from './brn-field-token';
import { brnLabelableCell } from './brn-labelable-cell';

@Directive({
	selector: '[brnFieldItem]',
	exportAs: 'brnFieldItem',
	providers: [
		{ provide: BRN_FIELD_ITEM, useExisting: forwardRef(() => BrnFieldItem) },
		{ provide: BRN_LABELABLE, useFactory: () => inject(BrnFieldItem).labelable },
	],
	host: BRN_FIELD_PART_HOST,
})
export class BrnFieldItem implements BrnFieldItemRef {
	private readonly _field = inject(BRN_FIELD, { optional: true });
	public readonly labelable: BrnLabelableRef = brnLabelableCell(
		'item',
		() => this._field,
		() => ({
			kind: 'item',
			itemDisabled: this.disabled(),
		}),
	);

	public readonly disabledInput = input<boolean, unknown>(false, { alias: 'disabled', transform: booleanAttribute });

	private readonly _part = brnFieldPart((parentDisabled) => ({
		kind: 'item',
		itemDisabled: parentDisabled || this.disabledInput(),
	}));

	public readonly marks = this._part.marks;
	public readonly disabled = computed(() => this._part.facts().disabled);
}
