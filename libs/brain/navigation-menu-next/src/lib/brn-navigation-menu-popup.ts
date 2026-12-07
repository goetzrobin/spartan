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
	signal,
	type Signal,
} from '@angular/core';
import { injectElementSize } from '@spartan-ng/brain/core';
import {
	BrnPopoverArrow,
	BrnPopoverContent,
	BrnPopoverPortal,
	brnPopoverInstant,
} from '@spartan-ng/brain/popover-next';
import { BrnNavigationMenu, brnNavigationMenuParent } from './brn-navigation-menu';
import { brnNavigationMenuInDocumentOrder } from './brn-navigation-menu-list';
import { brnNavigationMenuContentKey, brnNavigationMenuTarget } from './model/brn-navigation-menu-keys';

interface BrnNavigationMenuSize {
	readonly width: number;
	readonly height: number;
}

function brnNavigationMenuPixels(value: number | undefined): string | null {
	return value === undefined ? null : `${value}px`;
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
	hostDirectives: [{ directive: BrnPopoverContent, inputs: ['id'] }],
	host: {
		'[attr.role]': '"group"',
		'[attr.data-orientation]': '_menu.orientation()',
		'[attr.data-activation-direction]': '_menu.activationDirection()',
		'[attr.data-instant]': '_instant()',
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
	protected readonly _instant = computed(() => brnPopoverInstant(this._menu.popover.api.state()));
	private readonly _measured = signal<Signal<BrnNavigationMenuSize | undefined> | null>(null);
	private readonly _size = computed(() => this._measured()?.() ?? null);
	protected readonly _width = computed(() => brnNavigationMenuPixels(this._size()?.width));
	protected readonly _height = computed(() => brnNavigationMenuPixels(this._size()?.height));

	public measure(size: Signal<BrnNavigationMenuSize | undefined>): () => void {
		this._measured.set(size);
		return () => {
			this._measured.update((current) => (current === size ? null : current));
		};
	}
}

@Component({
	selector: 'brn-navigation-menu-viewport',
	imports: [NgTemplateOutlet],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		'[style.display]': '"block"',
		'(keydown)': 'onKeyDown($event)',
		'(pointerenter)': 'onPointerEnter($event)',
		'(pointerleave)': 'onPointerLeave($event)',
	},
	template: `
		<ng-container [ngTemplateOutlet]="_template()" />
	`,
})
export class BrnNavigationMenuViewport {
	private readonly _menu = brnNavigationMenuParent(
		inject(BrnNavigationMenu, { optional: true }),
		'brn-navigation-menu-viewport',
		'brnNavigationMenu',
	);
	private readonly _element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _popup = inject(BrnNavigationMenuPopup, { optional: true });
	private readonly _inline = this._popup === null;
	protected readonly _template = computed(() => this._menu.shown()?.template() ?? null);

	constructor() {
		const destroyRef = inject(DestroyRef);
		if (this._popup === null) destroyRef.onDestroy(this._menu.attachInlineViewport(this._element));
		else destroyRef.onDestroy(this._popup.measure(injectElementSize()));
	}

	protected onKeyDown(event: KeyboardEvent): void {
		if (event.key === 'Tab') {
			this._tab(event);
			return;
		}
		const stops = this._menu
			.root()
			.stops()
			.filter((stop) => stop.element.parentElement?.closest('brn-navigation-menu-viewport') === this._element)
			.sort(brnNavigationMenuInDocumentOrder);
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
			true,
		);
		stops[index]?.element.focus();
	}

	private _tab(event: KeyboardEvent): void {
		if (!this._inline) return;
		const inside = this._menu.tabStopsWithin(this._element);
		const edge = event.shiftKey ? inside[0] : inside.at(-1);
		if (edge?.element !== event.target) return;
		const active = this._menu.active()?.element;
		if (active === undefined) return;
		const triggers = this._menu
			.tabStopsWithin(this._menu.popover.element)
			.filter((stop) => !this._element.contains(stop.element));
		const owner = triggers.findIndex((stop) => active.contains(stop.element));
		const target = triggers[event.shiftKey ? owner : owner + 1];
		if (owner === -1 || target === undefined) return;
		event.preventDefault();
		event.stopPropagation();
		target.element.focus();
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
})
export class BrnNavigationMenuArrow {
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
		inject(DestroyRef).onDestroy(this._menu.root().registerStop({ element, disabled: () => this.disabled() }));
	}

	protected onClick(event: MouseEvent): void {
		if (this.disabled()) {
			event.preventDefault();
			return;
		}
		if (!this.closeOnClick()) return;
		if (this._menu.parent === null) this._menu.popover.send({ type: 'close-press' });
		else this._menu.root().close();
	}
}
