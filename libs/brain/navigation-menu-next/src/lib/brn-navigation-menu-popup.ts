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
import {
	BrnPopoverArrow,
	BrnPopoverContent,
	BrnPopoverPortal,
	brnPopoverInstant,
} from '@spartan-ng/brain/popover-next';
import { BrnNavigationMenu, brnNavigationMenuParent } from './brn-navigation-menu';
import { BrnNavigationMenuList } from './brn-navigation-menu-list';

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
}

@Component({
	selector: 'brn-navigation-menu-viewport',
	imports: [NgTemplateOutlet],
	changeDetection: ChangeDetectionStrategy.OnPush,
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
	protected readonly _template = computed(() => this._menu.shown()?.template() ?? null);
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
		const list = inject(BrnNavigationMenuList, { optional: true });
		if (list === null) return;
		const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
		inject(DestroyRef).onDestroy(list.register({ element, disabled: () => this.disabled() }));
	}

	protected onClick(event: MouseEvent): void {
		if (this.disabled()) {
			event.preventDefault();
			return;
		}
		if (this.closeOnClick()) this._menu.popover.send({ type: 'close-press' });
	}
}
