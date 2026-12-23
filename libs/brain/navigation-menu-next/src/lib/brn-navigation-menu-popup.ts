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
import { brnBooleanOrTrue } from '@spartan-ng/brain/core';
import {
	BRN_POPOVER_FIXED_SIZE,
	BrnPopoverArrow,
	BrnPopoverPopup,
	BrnPopoverPortal,
	provideBrnPopoverFamily,
} from '@spartan-ng/brain/popover-next';
import { BrnNavigationMenu, brnNavigationMenuParent } from './brn-navigation-menu';
import { brnNavigationMenuContentChanges } from './brn-navigation-menu-content-changes';
import { injectBrnNavigationMenuPanel } from './brn-navigation-menu-item';
import { BrnNavigationMenuKeptPanel } from './brn-navigation-menu-panel-view';
import { brnNavigationMenuTabbables } from './brn-navigation-menu-placement';
import { brnNavigationMenuContentKey, brnNavigationMenuTarget } from './model/brn-navigation-menu-keys';

@Directive({
	selector: '[brnNavigationMenuPortal]',
	exportAs: 'brnNavigationMenuPortal',
	hostDirectives: [
		{
			directive: BrnPopoverPortal,
			inputs: [
				'brnPopoverPortalContext: brnNavigationMenuPortalContext',
				'brnPopoverPortalContainer: brnNavigationMenuPortalContainer',
			],
		},
	],
})
export class BrnNavigationMenuPortal {}

@Directive({
	selector: '[brnNavigationMenuPopup]',
	exportAs: 'brnNavigationMenuPopup',
	providers: [provideBrnPopoverFamily('brnNavigationMenu')],
	hostDirectives: [{ directive: BrnPopoverPopup, inputs: ['id', 'positionerClass'] }],
	host: {
		'[attr.role]': '"group"',
		'[attr.data-orientation]': '_menu.settings.orientation()',
		'[attr.data-activation-direction]': '_menu.activationDirection()',
		'[attr.data-instant]': '_menu.instant() ? "" : null',
		'[style.transition]': '_menu.popover.startingStyle() ? "none" : null',
		'[style.pointer-events]': '_menu.pointerLock.locked() ? "auto" : null',
		'(pointerenter)': 'onPointerEnter($event)',
	},
})
export class BrnNavigationMenuPopup {
	protected readonly _menu = inject(BrnNavigationMenu);
	protected readonly _portal = brnNavigationMenuParent(
		inject(BrnPopoverPortal, { optional: true }),
		'brnNavigationMenuPopup',
		'*brnNavigationMenuPortal',
	);

	constructor() {
		this._menu.send({ type: 'popup-mounted', open: this._menu.popover.api.state().kind === 'open' });
	}

	protected onPointerEnter(event: PointerEvent): void {
		if (event.pointerType === 'mouse') this._menu.pointerLock.popupEntered();
	}
}

@Component({
	selector: 'brn-navigation-menu-viewport',
	imports: [NgTemplateOutlet, BrnNavigationMenuKeptPanel],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		'[style.display]': '"block"',
		'[style.pointer-events]': '_inline && _menu.pointerLock.locked() ? "auto" : null',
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
	public readonly loopFocus = input<boolean, unknown>(true, { transform: brnBooleanOrTrue });

	protected readonly _menu = brnNavigationMenuParent(
		inject(BrnNavigationMenu, { optional: true }),
		'brn-navigation-menu-viewport',
		'brnNavigationMenu',
	);
	private readonly _element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _popup = inject(BrnNavigationMenuPopup, { optional: true });
	protected readonly _inline = this._popup === null;
	private readonly _size = this._menu.popover.parts.size;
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
		if (this._popup === null) {
			inject(DestroyRef).onDestroy(this._menu.popover.parts.registerHoverArea(this._element));
			return;
		}
		const menu = this._menu;
		const destroyRef = inject(DestroyRef);
		destroyRef.onDestroy(
			menu.popover.parts.registerViewport({
				sizing: BRN_POPOVER_FIXED_SIZE,
				measuring: () => () => undefined,
				ownerChanged: () => undefined,
				payloadChanged: () => undefined,
			}),
		);
		destroyRef.onDestroy(
			brnNavigationMenuContentChanges(this._element, () => {
				this._size.send({ type: 'content-mutated' });
			}),
		);
		destroyRef.onDestroy(() => {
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
		if (event.defaultPrevented) return;
		const target = this._menu.tabTarget(this._tabFrom(event), event.shiftKey) ?? this._triggerAfter(event);
		if (target === null) return;
		event.preventDefault();
		event.stopPropagation();
		target.focus();
	}

	private _triggerAfter(event: KeyboardEvent): HTMLElement | null {
		if (!this._inline || event.shiftKey || this._menu.panelStops(this._menu.shown()).length > 0) return null;
		if (brnNavigationMenuTabbables(this._element).at(-1) !== event.target) return null;
		const list = this._menu.listStops();
		const owner = list.findIndex((stop) => stop.item === this._menu.active());
		return owner === -1 ? null : (list.slice(owner + 1).find((stop) => !stop.disabled())?.element ?? null);
	}

	private _tabFrom(event: KeyboardEvent): EventTarget | null {
		const last = this._menu.panelStops(this._menu.shown()).at(-1)?.element;
		if (event.shiftKey || last === undefined || !(event.target instanceof Element)) return event.target;
		const after = brnNavigationMenuTabbables(this._element).filter(
			(element) => last.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING,
		);
		if (after.length === 0) return event.target;
		return after.at(-1) === event.target ? last : null;
	}

	protected onPointerEnter(event: PointerEvent): void {
		if (!this._inline || event.pointerType !== 'mouse') return;
		this._menu.popover.hover.popupEntered();
		this._menu.pointerLock.popupEntered();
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
		'[attr.data-active]': 'active() ? "" : null',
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
		if (this.closeOnClick()) this._menu.linkPressed(event);
	}
}
