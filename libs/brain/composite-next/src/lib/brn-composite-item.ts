import {
	booleanAttribute,
	computed,
	DestroyRef,
	Directive,
	ElementRef,
	inject,
	input,
	type OnChanges,
	type Signal,
	type SimpleChanges,
} from '@angular/core';
import { brnOptional } from '@spartan-ng/brain/core';
import { BRN_COMPOSITE_ROOT, type BrnCompositeItemRef } from './brn-composite-token';
import { brnCompositeTabIndex } from './model/brn-composite-derived';
import type { BrnCompositeItemInputs } from './model/brn-composite-model';

@Directive({
	selector: '[brnCompositeItem]',
	exportAs: 'brnCompositeItem',
	host: {
		'[attr.tabindex]': '_tabIndex()',
	},
})
export class BrnCompositeItem<Metadata = unknown> implements BrnCompositeItemRef, OnChanges {
	private readonly _root = inject(BRN_COMPOSITE_ROOT, { optional: true });
	public readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

	public readonly explicitIndex = input<number | undefined, number | null | undefined>(undefined, {
		alias: 'index',
		transform: brnOptional,
	});
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly focusableWhenDisabled = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly active = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly label = input<string | null | undefined>(undefined);
	public readonly labelElement = input<HTMLElement | undefined, HTMLElement | null | undefined>(undefined, {
		transform: brnOptional,
	});
	public readonly metadata = input<Metadata | undefined, Metadata | null | undefined>(undefined, {
		transform: brnOptional,
	});

	public readonly index: Signal<number> = computed(() => (this._root === null ? -1 : this._root.indexOf(this)));
	public readonly highlighted: Signal<boolean> = computed(
		() => this._root !== null && this._root.highlightedItem() === this,
	);
	protected readonly _tabIndex = computed(() =>
		this._root === null ? null : brnCompositeTabIndex(this.index(), this._root.currentIndex(), this._root.inert()),
	);

	constructor() {
		const root = this._root;
		if (root === null) return;
		inject(DestroyRef).onDestroy(() => {
			root.send({ type: 'item-removed', item: this, rootConnected: root.connected() });
		});
		root.send({ type: 'item-added', item: this, inputs: this._inputs() });
	}

	ngOnChanges(changes: SimpleChanges<BrnCompositeItem<Metadata>>): void {
		const inputs = this._inputs();
		const patch: Partial<BrnCompositeItemInputs> = {
			...(changes.explicitIndex === undefined ? {} : { index: inputs.index }),
			...(changes.disabled === undefined ? {} : { disabled: inputs.disabled }),
			...(changes.focusableWhenDisabled === undefined ? {} : { focusableWhenDisabled: inputs.focusableWhenDisabled }),
			...(changes.active === undefined ? {} : { active: inputs.active }),
		};
		if (Object.keys(patch).length > 0) this.changeInputs(patch);
	}

	public changeInputs(inputs: Partial<BrnCompositeItemInputs>): void {
		this._root?.send({ type: 'item-input-changed', item: this, inputs });
	}

	private _inputs(): BrnCompositeItemInputs {
		return {
			index: this.explicitIndex() ?? null,
			disabled: this.disabled(),
			focusableWhenDisabled: this.focusableWhenDisabled(),
			active: this.active(),
		};
	}
}
