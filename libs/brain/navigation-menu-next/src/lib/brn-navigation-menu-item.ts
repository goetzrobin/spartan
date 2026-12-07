import {
	Directive,
	ElementRef,
	InjectionToken,
	type OnDestroy,
	type Provider,
	TemplateRef,
	computed,
	inject,
	input,
	signal,
} from '@angular/core';
import { BrnPopoverIds, type BrnTriggerId } from '@spartan-ng/brain/popover-next';
import { BrnNavigationMenu, type BrnNavigationMenuItemRef, brnNavigationMenuParent } from './brn-navigation-menu';

@Directive({
	selector: '[brnNavigationMenuItem]',
	exportAs: 'brnNavigationMenuItem',
})
export class BrnNavigationMenuItem implements OnDestroy {
	public readonly value = input<unknown>(undefined);

	private readonly _menu = brnNavigationMenuParent(
		inject(BrnNavigationMenu, { optional: true }),
		'brnNavigationMenuItem',
		'brnNavigationMenu',
	);
	private readonly _generatedValue = inject(BrnPopoverIds).next('navigation-menu-item');
	public readonly trigger = signal<BrnTriggerId | null>(null);
	public readonly template = signal<TemplateRef<unknown> | null>(null);
	public readonly ref: BrnNavigationMenuItemRef = {
		element: inject<ElementRef<HTMLElement>>(ElementRef).nativeElement,
		value: () => this.value() ?? this._generatedValue,
		trigger: () => this.trigger(),
		template: () => this.template(),
	};
	public readonly isActive = computed(() => this._menu.active() === this.ref);
	private readonly _unregister = this._menu.register(this.ref);

	ngOnDestroy(): void {
		this._unregister();
	}
}

export const BRN_NAVIGATION_MENU_PANEL = new InjectionToken<BrnNavigationMenuItemRef>('BrnNavigationMenuPanel');

export function provideBrnNavigationMenuPanel(): Provider {
	return { provide: BRN_NAVIGATION_MENU_PANEL, useFactory: () => inject(BrnNavigationMenuItem).ref };
}

export function injectBrnNavigationMenuPanel(): BrnNavigationMenuItemRef | null {
	return inject(BRN_NAVIGATION_MENU_PANEL, { optional: true });
}

@Directive({ selector: 'ng-template[brnNavigationMenuContent]', providers: [provideBrnNavigationMenuPanel()] })
export class BrnNavigationMenuContent implements OnDestroy {
	private readonly _item = brnNavigationMenuParent(
		inject(BrnNavigationMenuItem, { optional: true }),
		'brnNavigationMenuContent',
		'brnNavigationMenuItem',
	);
	private readonly _template = inject<TemplateRef<unknown>>(TemplateRef);

	constructor() {
		this._item.template.set(this._template);
	}

	ngOnDestroy(): void {
		if (this._item.template() === this._template) this._item.template.set(null);
	}
}

@Directive({
	selector: '[brnNavigationMenuIcon]',
	exportAs: 'brnNavigationMenuIcon',
	host: {
		'aria-hidden': 'true',
		'[attr.data-popup-open]': '_item.isActive() ? "" : null',
	},
})
export class BrnNavigationMenuIcon {
	protected readonly _item = brnNavigationMenuParent(
		inject(BrnNavigationMenuItem, { optional: true }),
		'brnNavigationMenuIcon',
		'brnNavigationMenuItem',
	);
}
