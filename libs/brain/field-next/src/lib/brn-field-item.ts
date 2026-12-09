import {
	booleanAttribute,
	DestroyRef,
	Directive,
	forwardRef,
	inject,
	input,
	type OnChanges,
	type SimpleChanges,
} from '@angular/core';
import { BRN_FIELD_PART_HOST, brnFieldPart } from './brn-field-part';
import {
	BRN_FIELD,
	BRN_FIELD_ITEM,
	BRN_LABELABLE,
	type BrnFieldItemRef,
	type BrnFieldWatcher,
	type BrnLabelableRef,
} from './brn-field-token';
import { brnFieldWatchers } from './brn-field-watchers';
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
export class BrnFieldItem implements BrnFieldItemRef, OnChanges {
	private readonly _field = inject(BRN_FIELD, { optional: true });
	private readonly _parent = inject(BRN_FIELD_ITEM, { optional: true, skipSelf: true });
	private readonly _watchers = brnFieldWatchers();
	private readonly _outerWatcher: BrnFieldWatcher = {
		disabledChanged: (disabled) => {
			this._watchers.inheritedChanged(disabled);
		},
	};
	protected readonly _teardown = inject(DestroyRef).onDestroy(() => {
		if (this._parent === null) this._field?.unwatchDisabled(this._outerWatcher);
		else this._parent.unwatch(this._outerWatcher);
	});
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
	public readonly disabled = this._watchers.disabled;

	constructor() {
		if (this._parent === null) this._field?.watchDisabled(this._outerWatcher);
		else this._parent.watch(this._outerWatcher);
	}

	ngOnChanges(changes: SimpleChanges<BrnFieldItem>): void {
		if (changes.disabledInput !== undefined) this._watchers.ownChanged(this.disabledInput());
	}

	public watch(watcher: BrnFieldWatcher): void {
		this._watchers.join(watcher);
	}

	public unwatch(watcher: BrnFieldWatcher): void {
		this._watchers.leave(watcher);
	}
}
