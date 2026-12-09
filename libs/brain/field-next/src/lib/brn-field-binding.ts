import { computed, Directive, type DoCheck, inject, Injector, type Signal, untracked } from '@angular/core';
import { ControlContainer, NgControl } from '@angular/forms';
import { brnFieldCell } from './brn-field-cell';
import { brnFieldFormsAdapter } from './brn-field-forms';
import {
	BRN_FIELD,
	BRN_FIELD_ITEM,
	BRN_LABELABLE,
	type BrnFieldProgramEvent,
	type BrnFieldRef,
} from './brn-field-token';
import { brnFieldFormsFactsOf } from './model/brn-field-reads';
import { brnLabelableDescribedBy } from './model/brn-labelable-model';

const NO_IDS: readonly string[] = [];

@Directive({
	selector: '[brnFieldBinding]',
	exportAs: 'brnFieldBinding',
})
export class BrnFieldBinding implements DoCheck {
	private readonly _injector = inject(Injector);
	private readonly _root = inject(BRN_FIELD, { optional: true });
	private readonly _item = inject(BRN_FIELD_ITEM, { optional: true });
	private readonly _parent = inject(BrnFieldBinding, { optional: true, skipSelf: true });
	private readonly _adapter = computed(() =>
		brnFieldFormsAdapter(this.ngControl(), this._injector.get(ControlContainer, null, { optional: true })),
	);

	public readonly ngControl: Signal<NgControl | null> = computed((): NgControl | null => {
		const own = this._injector.get(NgControl, null, { self: true, optional: true });
		if (own !== null) return own;
		const inherited = this._injector.get(NgControl, null, { skipSelf: true, optional: true });
		return inherited === null || this._parent?.ngControl() === inherited ? null : inherited;
	});

	public readonly labelable = inject(BRN_LABELABLE, { optional: true });
	public readonly field: BrnFieldRef = this._root ?? brnFieldCell({ native: 'ignored', validate: () => null }).ref;
	public readonly inField = this._root !== null;
	public readonly inItem = this._item !== null;
	public readonly forms = computed(() => brnFieldFormsFactsOf(this.field.state()));
	public readonly formsStyle = computed(() => this._adapter()?.style ?? null);
	public readonly disabled = computed(() => this.field.disabled() || (this._item?.disabled() ?? false));
	public readonly invalid = computed(() => this.field.facts().valid === false && !this.field.disabled());
	public readonly labelId = computed(() => this.labelable?.labelId() ?? null);
	public readonly messageIds = computed(() => this.labelable?.messageIds() ?? NO_IDS);

	ngDoCheck(): void {
		const adapter = untracked(this._adapter);
		if (adapter === null) return;
		const facts = adapter.observe();
		if (facts === null) this.field.send({ type: 'forms-released' });
		else this.field.send({ type: 'forms-observed', facts });
	}

	public send(event: BrnFieldProgramEvent): void {
		this.field.send(event);
	}

	public describedBy(own: string | null): string | null {
		return brnLabelableDescribedBy(own, NO_IDS, this.messageIds());
	}
}
