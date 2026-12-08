import { DestroyRef, Directive, ElementRef, computed, inject } from '@angular/core';
import { BrnNavigationMenu, brnNavigationMenuParent } from './brn-navigation-menu';
import { injectBrnNavigationMenuPanel } from './brn-navigation-menu-item';
import { brnNavigationMenuPanelView } from './model/brn-navigation-menu-panels';

@Directive({
	selector: '[brnNavigationMenuContentElement]',
	exportAs: 'brnNavigationMenuContentElement',
	host: {
		'[attr.data-open]': '_open() ? "" : null',
		'[attr.data-closed]': '_open() ? null : ""',
		'[attr.data-starting-style]': '_view().startingStyle ? "" : null',
		'[attr.data-ending-style]': '_view().endingStyle ? "" : null',
		'[attr.data-activation-direction]': '_menu.activationDirection()',
		'[attr.inert]': '_view().inert ? "" : null',
		'[style.position]': '_view().outOfFlow ? "absolute" : null',
		'[style.top]': '_view().outOfFlow ? "0px" : null',
		'[style.left]': '_view().outOfFlow ? "0px" : null',
		'(focusin)': 'onFocusIn()',
		'(focusout)': 'onFocusOut($event)',
	},
})
export class BrnNavigationMenuContentElement {
	protected readonly _menu = brnNavigationMenuParent(
		inject(BrnNavigationMenu, { optional: true }),
		'brnNavigationMenuContentElement',
		'brnNavigationMenu',
	);
	private readonly _panel = brnNavigationMenuParent(
		injectBrnNavigationMenuPanel(),
		'brnNavigationMenuContentElement',
		'brnNavigationMenuContent',
	);
	private readonly _element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	protected readonly _open = computed(() => this._menu.active() === this._panel);
	protected readonly _view = computed(() => brnNavigationMenuPanelView(this._menu.motion.panels(), this._panel));

	constructor() {
		inject(DestroyRef).onDestroy(this._menu.motion.registerContent({ panel: this._panel, element: this._element }));
	}

	protected onFocusIn(): void {
		this._menu.motion.contentFocused(this._panel);
	}

	protected onFocusOut(event: FocusEvent): void {
		const next = event.relatedTarget;
		if (next instanceof Node && this._element.contains(next)) return;
		this._menu.motion.contentBlurred(this._panel);
	}
}
