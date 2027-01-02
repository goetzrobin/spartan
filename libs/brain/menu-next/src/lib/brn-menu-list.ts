import { Directive, ElementRef, type OnDestroy, computed, inject, input } from '@angular/core';
import { BrnPopoverIds } from '@spartan-ng/brain/popover-next';
import { injectBrnMenuLabelledBy } from './brn-menu-label';
import { type BrnMenuListRef, BrnMenuStore } from './brn-menu-store';

/** Holds the items of a menu whose popup has other content too: it takes the menu role from the popup. */
@Directive({
	selector: '[brnMenuList]',
	exportAs: 'brnMenuList',
	host: {
		role: 'menu',
		tabindex: '-1',
		'[id]': 'listId()',
		'(keydown)': 'onKeyDown($event)',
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
		this._menu.listRendered(this._ref);
	}

	protected onKeyDown(event: KeyboardEvent): void {
		const input = this._menu.input();
		if (event.defaultPrevented || input === null || this._menu.inputHeld()) return;
		this._menu.send({ type: 'focus-off-input', via: 'list-key' }, event);
		input.press(event, 'list');
	}

	ngOnDestroy(): void {
		this._menu.listRemoved(this._ref);
	}
}
