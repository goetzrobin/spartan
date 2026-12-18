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
} from '@angular/core';
import { type BrnPointerType, brnProgram } from '@spartan-ng/brain/core';
import { BrnPopoverIds, type BrnTriggerId, provideBrnPopoverFormIsolation } from '@spartan-ng/brain/popover-next';
import { BrnNavigationMenu, type BrnNavigationMenuItemRef, brnNavigationMenuParent } from './brn-navigation-menu';
import { BrnNavigationMenuKeptPanel } from './brn-navigation-menu-panel-view';
import {
	type BrnNavigationMenuItemEvent,
	type BrnNavigationMenuItemState,
	initialBrnNavigationMenuItem,
	nextBrnNavigationMenuItem,
} from './model/brn-navigation-menu-item-model';

type BrnItemState = BrnNavigationMenuItemState<BrnTriggerId, BrnNavigationMenuContent>;
export type BrnNavigationMenuItemSent = BrnNavigationMenuItemEvent<BrnTriggerId, BrnNavigationMenuContent>;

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
	private readonly _program = brnProgram({
		initial: initialBrnNavigationMenuItem<BrnTriggerId, BrnNavigationMenuContent>(),
		update: (state: BrnItemState, event: BrnNavigationMenuItemSent) => ({
			...nextBrnNavigationMenuItem(state, event),
			result: null,
		}),
		run: () => undefined,
	});
	public readonly trigger = computed(() => this._program.state().trigger);
	public readonly content = computed(() => this._program.state().content);
	public readonly pointer = computed((): BrnPointerType => this._program.state().pointer);
	public readonly ref: BrnNavigationMenuItemRef = {
		element: inject<ElementRef<HTMLElement>>(ElementRef).nativeElement,
		value: () => this.value() ?? this._generatedValue,
		trigger: () => this.trigger(),
		template: () => this.content()?.template ?? null,
		keepMounted: () => this.content()?.keepMounted() ?? false,
	};
	public readonly isActive = computed(() => this._menu.active() === this.ref);
	private readonly _unregister = this._menu.registry.registerItem(this.ref);

	public send(event: BrnNavigationMenuItemSent): void {
		this._program.send(event);
	}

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
		this._item.send({ type: 'content-attached', content: this });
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
		this._item.send({ type: 'content-detached', content: this });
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
