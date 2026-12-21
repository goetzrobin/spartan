import { Directive, ElementRef, type OnDestroy, computed, inject, input } from '@angular/core';
import { BrnPopoverIds } from '@spartan-ng/brain/popover-next';
import { injectBrnMenuLabelledBy } from './brn-menu-label';
import { type BrnMenuListRef, BrnMenuStore } from './brn-menu-store';

const SECOND_LIST =
	'BrnMenu: a popup can hold only one brnMenuList. ' +
	'The list takes the menu role from the popup, and the trigger names it as the menu it controls. ' +
	'Fix: keep one `brnMenuList` in the popup and put all items in it.';

/** Holds the items of a menu whose popup has other content too: it takes the menu role from the popup. */
@Directive({
	selector: '[brnMenuList]',
	exportAs: 'brnMenuList',
	host: {
		role: 'menu',
		tabindex: '-1',
		'[id]': 'listId()',
		'[attr.aria-labelledby]': '_labelledBy()',
		'[attr.aria-orientation]': '_menu.orientation() === "horizontal" ? "horizontal" : null',
	},
})
export class BrnMenuList implements OnDestroy {
	public readonly id = input<string | undefined>(undefined);

	private readonly _generatedId = inject(BrnPopoverIds).next('menu-list');
	public readonly listId = computed(() => this.id() ?? this._generatedId);
	protected readonly _menu = inject(BrnMenuStore);
	protected readonly _labelledBy = injectBrnMenuLabelledBy();
	private readonly _ref: BrnMenuListRef = {
		element: inject<ElementRef<HTMLElement>>(ElementRef).nativeElement,
		id: this.listId,
	};

	constructor() {
		if (this._menu.listRendered(this._ref) === 'refused') throw new Error(SECOND_LIST);
	}

	ngOnDestroy(): void {
		this._menu.listRemoved(this._ref);
	}
}
