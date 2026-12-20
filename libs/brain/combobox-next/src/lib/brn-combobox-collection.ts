import { NgTemplateOutlet } from '@angular/common';
import {
	ChangeDetectionStrategy,
	Component,
	Directive,
	Injector,
	TemplateRef,
	ViewContainerRef,
	computed,
	inject,
	input,
} from '@angular/core';
import { BrnComboboxGroup } from './brn-combobox-group';
import { BRN_COMBOBOX_OPTIONS } from './brn-combobox-options';

export interface BrnComboboxCollectionContext<Item> {
	readonly $implicit: Item;
	readonly index: number;
}

@Component({
	selector: 'brn-combobox-collection-view',
	imports: [NgTemplateOutlet],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { '[style.display]': '"contents"' },
	template: `
		@for (item of _collection.data(); track item) {
			<ng-container
				[ngTemplateOutlet]="_collection.template"
				[ngTemplateOutletContext]="{ $implicit: item, index: $index }"
			/>
		}
	`,
})
export class BrnComboboxCollectionView {
	protected readonly _collection = inject(BrnComboboxCollection);
}

@Directive({ selector: '[brnComboboxCollection]' })
export class BrnComboboxCollection<Item = unknown> {
	public readonly of = input<readonly Item[] | undefined>(undefined, { alias: 'brnComboboxCollectionOf' });
	public readonly template = inject<TemplateRef<BrnComboboxCollectionContext<Item>>>(TemplateRef);
	private readonly _options = inject(BRN_COMBOBOX_OPTIONS);
	private readonly _group = inject(BrnComboboxGroup, { optional: true });

	public readonly data = computed<readonly unknown[]>(() => {
		const of = this.of();
		if (of !== undefined) return of;
		if (this._group !== null) return this._group.items() ?? [];
		return this._options.items()?.data ?? [];
	});

	public readonly view = inject(ViewContainerRef).createComponent(BrnComboboxCollectionView, {
		injector: Injector.create({
			providers: [{ provide: BrnComboboxCollection, useValue: this }],
			parent: inject(Injector),
		}),
	});

	static ngTemplateContextGuard<Item>(
		_directive: BrnComboboxCollection<Item>,
		_context: unknown,
	): _context is BrnComboboxCollectionContext<Item> {
		return true;
	}
}
