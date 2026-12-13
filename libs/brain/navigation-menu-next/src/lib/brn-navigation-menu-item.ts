import {
	Directive,
	ElementRef,
	InjectionToken,
	type OnChanges,
	type OnDestroy,
	type Provider,
	type SimpleChanges,
	TemplateRef,
	ViewContainerRef,
	booleanAttribute,
	computed,
	inject,
	input,
	signal,
} from '@angular/core';
import { BrnPopoverIds, type BrnTriggerId, provideBrnPopoverFormIsolation } from '@spartan-ng/brain/popover-next';
import { BrnNavigationMenu, type BrnNavigationMenuItemRef, brnNavigationMenuParent } from './brn-navigation-menu';
import { BrnNavigationMenuKeptPanel } from './brn-navigation-menu-panel-view';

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
	public readonly content = signal<BrnNavigationMenuContent | null>(null);
	public readonly ref: BrnNavigationMenuItemRef = {
		element: inject<ElementRef<HTMLElement>>(ElementRef).nativeElement,
		value: () => this.value() ?? this._generatedValue,
		trigger: () => this.trigger(),
		template: () => this.content()?.template ?? null,
		keepMounted: () => this.content()?.keepMounted() ?? false,
	};
	public readonly isActive = computed(() => this._menu.active() === this.ref);
	private readonly _unregister = this._menu.registry.registerItem(this.ref);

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

@Directive({
	selector: 'ng-template[brnNavigationMenuContent]',
	exportAs: 'brnNavigationMenuContent',
	providers: [provideBrnNavigationMenuPanel(), provideBrnPopoverFormIsolation()],
})
export class BrnNavigationMenuContent implements OnChanges, OnDestroy {
	public readonly keepMounted = input<boolean, unknown>(false, { transform: booleanAttribute });

	private readonly _item = brnNavigationMenuParent(
		inject(BrnNavigationMenuItem, { optional: true }),
		'brnNavigationMenuContent',
		'brnNavigationMenuItem',
	);
	private readonly _menu = inject(BrnNavigationMenu);
	public readonly template = inject<TemplateRef<unknown>>(TemplateRef);
	private readonly _container = inject(ViewContainerRef);
	private readonly _inline = computed(() => this._menu.registry.keptHost() === null);

	constructor() {
		this._item.content.set(this);
	}

	ngOnChanges(changes: SimpleChanges<BrnNavigationMenuContent>): void {
		const change = changes.keepMounted;
		if (change === undefined) return;
		const was = !change.firstChange && booleanAttribute(change.previousValue);
		if (was === this.keepMounted()) return;
		if (!this.keepMounted()) {
			this._container.clear();
			return;
		}
		const panel = this._container.createComponent(BrnNavigationMenuKeptPanel);
		panel.setInput('template', () => (this._inline() ? this.template : null));
		panel.setInput('hidden', true);
	}

	ngOnDestroy(): void {
		if (this._item.content() === this) this._item.content.set(null);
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
