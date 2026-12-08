import { NgTemplateOutlet } from '@angular/common';
import {
	ChangeDetectionStrategy,
	Component,
	DestroyRef,
	Directive,
	ElementRef,
	booleanAttribute,
	computed,
	inject,
	input,
} from '@angular/core';
import { injectElementSize } from '@spartan-ng/brain/core';
import {
	BrnPopoverArrow,
	BrnPopoverContent,
	BrnPopoverPortal,
	provideBrnPopoverFamily,
} from '@spartan-ng/brain/popover-next';
import { BrnNavigationMenu, brnNavigationMenuParent } from './brn-navigation-menu';
import { injectBrnNavigationMenuPanel } from './brn-navigation-menu-item';
import { BrnNavigationMenuKeptPanel } from './brn-navigation-menu-panel-view';
import { brnNavigationMenuContentKey, brnNavigationMenuTarget } from './model/brn-navigation-menu-keys';
import type { BrnNavigationMenuSizeState } from './model/brn-navigation-menu-size';

function brnNavigationMenuPixels(state: BrnNavigationMenuSizeState, side: 'width' | 'height'): string | null {
	switch (state.kind) {
		case 'unmeasured': {
			return null;
		}
		case 'measured': {
			return `${state[side]}px`;
		}
	}
}

@Directive({
	selector: '[brnNavigationMenuPortal]',
	hostDirectives: [
		{ directive: BrnPopoverPortal, inputs: ['brnPopoverPortalContext: brnNavigationMenuPortalContext'] },
	],
})
export class BrnNavigationMenuPortal {}

@Directive({
	selector: '[brnNavigationMenuPopup]',
	exportAs: 'brnNavigationMenuPopup',
	providers: [provideBrnPopoverFamily('brnNavigationMenu', 'brnNavigationMenuPopup')],
	hostDirectives: [{ directive: BrnPopoverContent, inputs: ['id', 'positionerClass'] }],
	host: {
		'[attr.role]': '"group"',
		'[attr.data-orientation]': '_menu.orientation()',
		'[attr.data-activation-direction]': '_menu.activationDirection()',
		'[attr.data-instant]': '_menu.instant() ? "" : null',
		'[style.transition]': '_menu.popover.startingStyle() ? "none" : null',
		'[style.--popup-width]': '_width()',
		'[style.--popup-height]': '_height()',
		'[style.--positioner-width]': '_width()',
		'[style.--positioner-height]': '_height()',
	},
})
export class BrnNavigationMenuPopup {
	protected readonly _menu = inject(BrnNavigationMenu);
	protected readonly _portal = brnNavigationMenuParent(
		inject(BrnPopoverPortal, { optional: true }),
		'brnNavigationMenuPopup',
		'*brnNavigationMenuPortal',
	);
	protected readonly _width = computed(() => brnNavigationMenuPixels(this._menu.size(), 'width'));
	protected readonly _height = computed(() => brnNavigationMenuPixels(this._menu.size(), 'height'));

	constructor() {
		this._menu.send({ type: 'popup-mounted', open: this._menu.popover.api.state().kind === 'open' });
	}
}

@Component({
	selector: 'brn-navigation-menu-viewport',
	imports: [NgTemplateOutlet, BrnNavigationMenuKeptPanel],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		'[style.display]': '"block"',
		'(keydown)': 'onKeyDown($event)',
		'(pointerenter)': 'onPointerEnter($event)',
		'(pointerleave)': 'onPointerLeave($event)',
	},
	template: `
		@for (panel of _kept(); track panel) {
			<brn-navigation-menu-kept-panel [template]="panel.template" [hidden]="!_rendered().includes(panel)" />
		}
		@for (panel of _passing(); track panel) {
			<ng-container [ngTemplateOutlet]="panel.template()" />
		}
	`,
})
export class BrnNavigationMenuViewport {
	public readonly loopFocus = input<boolean, unknown>(true, { transform: booleanAttribute });

	private readonly _menu = brnNavigationMenuParent(
		inject(BrnNavigationMenu, { optional: true }),
		'brn-navigation-menu-viewport',
		'brnNavigationMenu',
	);
	private readonly _element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _popup = inject(BrnNavigationMenuPopup, { optional: true });
	private readonly _inline = this._popup === null;
	protected readonly _kept = computed(() =>
		this._menu.registry.keptHost() === this ? this._menu.registry.items().filter((item) => item.keepMounted()) : [],
	);
	protected readonly _rendered = computed(() => {
		const active = this._menu.active();
		const leaving = this._menu.leaving();
		return this._menu.registry.items().filter((item) => item === active || leaving.includes(item));
	});
	protected readonly _passing = computed(() => this._rendered().filter((panel) => !this._kept().includes(panel)));

	constructor() {
		inject(DestroyRef).onDestroy(this._menu.registry.registerViewport(this));
		if (this._popup === null) return;
		const menu = this._menu;
		injectElementSize({
			onResize: (size) => {
				menu.send({ type: 'viewport-measured', width: size.width, height: size.height });
			},
		});
		inject(DestroyRef).onDestroy(() => {
			menu.send({ type: 'viewport-detached' });
		});
	}

	protected onKeyDown(event: KeyboardEvent): void {
		if (event.key === 'Tab') {
			this._tab(event);
			return;
		}
		const stops = this._menu.panelStops(this._menu.shown());
		const current = stops.findIndex((stop) => stop.element === event.target);
		if (current === -1) return;
		const move = brnNavigationMenuContentKey(event.key, getComputedStyle(this._element).direction === 'rtl');
		if (move === null) return;
		event.preventDefault();
		event.stopPropagation();
		const index = brnNavigationMenuTarget(
			stops.map((stop) => stop.disabled()),
			current,
			move,
			this.loopFocus(),
		);
		stops[index]?.element.focus();
	}

	private _tab(event: KeyboardEvent): void {
		if (!this._inline) return;
		const target = this._menu.tabTarget(event.target, event.shiftKey);
		if (target === null) return;
		event.preventDefault();
		event.stopPropagation();
		target.focus();
	}

	protected onPointerEnter(event: PointerEvent): void {
		if (this._inline && event.pointerType === 'mouse') this._menu.popover.hover.popupEntered();
	}

	protected onPointerLeave(event: PointerEvent): void {
		if (!this._inline || event.pointerType !== 'mouse') return;
		const hover = this._menu.popover.hover;
		hover.popupLeft(this._menu.popover.parts.triggerElement(hover.owner()), event);
	}
}

@Directive({
	selector: '[brnNavigationMenuArrow]',
	exportAs: 'brnNavigationMenuArrow',
	hostDirectives: [BrnPopoverArrow],
	host: {
		'[style.transition]': '_menu.popover.startingStyle() ? "none" : null',
	},
})
export class BrnNavigationMenuArrow {
	protected readonly _menu = inject(BrnNavigationMenu);
	protected readonly _popup = brnNavigationMenuParent(
		inject(BrnNavigationMenuPopup, { optional: true }),
		'brnNavigationMenuArrow',
		'brnNavigationMenuPopup',
	);
}

@Directive({
	selector: '[brnNavigationMenuLink]',
	exportAs: 'brnNavigationMenuLink',
	host: {
		'[attr.aria-current]': 'active() ? "page" : null',
		'[attr.data-active]': 'active() ? "true" : null',
		'[attr.aria-disabled]': 'disabled() ? "true" : null',
		'[attr.data-disabled]': 'disabled() ? "" : null',
		'(click)': 'onClick($event)',
	},
})
export class BrnNavigationMenuLink {
	public readonly active = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly closeOnClick = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

	private readonly _menu = brnNavigationMenuParent(
		inject(BrnNavigationMenu, { optional: true }),
		'brnNavigationMenuLink',
		'brnNavigationMenu',
	);

	constructor() {
		const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
		const panel = injectBrnNavigationMenuPanel();
		inject(DestroyRef).onDestroy(
			this._menu.root().registry.registerStop({
				element,
				menu: this._menu,
				item: null,
				place: panel === null ? 'list' : 'panel',
				panel,
				disabled: () => this.disabled(),
			}),
		);
	}

	protected onClick(event: MouseEvent): void {
		if (this.disabled()) {
			event.preventDefault();
			return;
		}
		if (this.closeOnClick()) this._menu.linkPressed();
	}
}
