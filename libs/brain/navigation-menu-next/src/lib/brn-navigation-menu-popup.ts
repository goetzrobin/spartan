import {
	ChangeDetectionStrategy,
	Component,
	DestroyRef,
	Directive,
	ElementRef,
	type Signal,
	booleanAttribute,
	computed,
	effect,
	inject,
	input,
	signal,
	untracked,
} from '@angular/core';
import { injectElementSize } from '@spartan-ng/brain/core';
import {
	BrnPopoverArrow,
	BrnPopoverContent,
	BrnPopoverPortal,
	brnPopoverInstant,
} from '@spartan-ng/brain/popover-next';
import { BrnNavigationMenu, brnNavigationMenuParent } from './brn-navigation-menu';
import { injectBrnNavigationMenuPanel } from './brn-navigation-menu-item';
import { BrnNavigationMenuPanelOutlet } from './brn-navigation-menu-panel-view';
import { brnNavigationMenuContentKey, brnNavigationMenuTarget } from './model/brn-navigation-menu-keys';
import {
	type BrnNavigationMenuSizeEvent,
	type BrnNavigationMenuSizeState,
	initialBrnNavigationMenuSize,
	nextBrnNavigationMenuSize,
} from './model/brn-navigation-menu-size';

interface BrnNavigationMenuSize {
	readonly width: number;
	readonly height: number;
}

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
	private readonly _size = signal(initialBrnNavigationMenuSize());
	protected readonly _width = computed(() => brnNavigationMenuPixels(this._size(), 'width'));
	protected readonly _height = computed(() => brnNavigationMenuPixels(this._size(), 'height'));

	constructor() {
		effect(() => {
			const measured = this._measured()?.();
			if (measured === undefined) return;
			untracked(() => {
				this._dispatch({ type: 'viewport-measured', width: measured.width, height: measured.height });
			});
		});
	}

	public measure(size: Signal<BrnNavigationMenuSize | undefined>): () => void {
		if (this._measured() !== null) {
			throw new Error('BrnNavigationMenuPopup: a popup holds one brn-navigation-menu-viewport, found a second one.');
		}
		this._measured.set(size);
		return () => {
			this._measured.set(null);
			this._dispatch({ type: 'viewport-detached' });
		};
	}

	private _dispatch(event: BrnNavigationMenuSizeEvent): void {
		this._size.set(nextBrnNavigationMenuSize(this._size(), event));
	}
}

@Component({
	selector: 'brn-navigation-menu-viewport',
	imports: [BrnNavigationMenuPanelOutlet],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		'[style.display]': '"block"',
		'(keydown)': 'onKeyDown($event)',
		'(pointerenter)': 'onPointerEnter($event)',
		'(pointerleave)': 'onPointerLeave($event)',
	},
	template: `
		@for (panel of _kept(); track panel) {
			<ng-container [brnNavigationMenuPanelOutlet]="panel" [brnNavigationMenuPanelOutletHidden]="panel !== _shown()" />
		}
		@if (_passing(); as panel) {
			<ng-container [brnNavigationMenuPanelOutlet]="panel" [brnNavigationMenuPanelOutletHidden]="false" />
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
	protected readonly _shown = computed(() => this._menu.shown());
	protected readonly _kept = computed(() => this._menu.items().filter((item) => item.keepMounted()));
	protected readonly _passing = computed(() => {
		const shown = this._shown();
		return shown === null || shown.keepMounted() ? null : shown;
	});

	constructor() {
		const destroyRef = inject(DestroyRef);
		destroyRef.onDestroy(this._menu.attachViewport());
		if (this._popup !== null) destroyRef.onDestroy(this._popup.measure(injectElementSize()));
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
		const panel = injectBrnNavigationMenuPanel();
		inject(DestroyRef).onDestroy(
			this._menu.root().registerStop({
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
