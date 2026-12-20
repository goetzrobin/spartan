import {
	DestroyRef,
	Directive,
	ElementRef,
	afterNextRender,
	booleanAttribute,
	computed,
	inject,
	input,
	isDevMode,
} from '@angular/core';
import {
	BrnDialogClose,
	BrnDialogDescription,
	BrnDialogPopup,
	BrnDialogTitle,
	BrnDialogTrigger,
} from '@spartan-ng/brain/dialog-next';
import {
	BrnPopover,
	BrnPopoverPortal,
	brnPopoverPresent,
	provideBrnPopoverFamily,
} from '@spartan-ng/brain/popover-next';
import {
	BRN_DRAWER_POPUP_OUTSIDE_VIEWPORT,
	brnDrawerMeasured,
	brnDrawerPopupTransform,
	brnDrawerRegisterSwipeProperties,
} from './brn-drawer-dom';
import { injectBrnDrawerRoot } from './brn-drawer-token';
import { BrnDrawerViewport } from './brn-drawer-viewport';
import { brnDrawerMeasuredHeight } from './model/brn-drawer-derived';
import { brnDrawerDataSwiping, brnDrawerDriverHoldsTransition } from './model/brn-drawer-swipe-driver';

const family = provideBrnPopoverFamily('brnDrawer');

@Directive({
	selector: '[brnDrawerTrigger]',
	exportAs: 'brnDrawerTrigger',
	providers: [family],
	hostDirectives: [BrnDialogTrigger],
})
export class BrnDrawerTrigger {}

@Directive({
	selector: '[brnDrawerPortal]',
	exportAs: 'brnDrawerPortal',
	providers: [family],
	hostDirectives: [
		{
			directive: BrnPopoverPortal,
			inputs: [
				'brnPopoverPortalContext: brnDrawerPortalContext',
				'brnPopoverPortalHandle: brnDrawerPortalHandle',
				'brnPopoverPortalContainer: brnDrawerPortalContainer',
			],
		},
	],
})
export class BrnDrawerPortal {}

@Directive({
	selector: '[brnDrawerBackdrop]',
	exportAs: 'brnDrawerBackdrop',
	host: {
		role: 'presentation',
		'[attr.hidden]': '_shown() ? null : ""',
		'[style.display]': '_rendered() ? null : "none"',
		'[style.pointer-events]': '_popover.isOpen() ? null : "none"',
		'[style.user-select]': '"none"',
		'[style.--drawer-swipe-progress]': '_drawer.swipeProgress()',
		'[style.--drawer-swipe-strength]': '_drawer.swipeStrength()',
		'[style.--drawer-height.px]': '_drawer.visual().frontmostHeight > 0 ? _drawer.visual().frontmostHeight : null',
		'[attr.data-open]': '_popover.isOpen() ? "" : null',
		'[attr.data-closed]': '_popover.isOpen() ? null : ""',
		'[attr.data-starting-style]': '_popover.startingStyle() ? "" : null',
		'[attr.data-ending-style]': '_popover.endingStyle() ? "" : null',
		'[attr.data-swiping]': '_swiping() ? "" : null',
		'[attr.data-swipe-dismiss]': '_drawer.swipeDismissed() ? "" : null',
	},
})
export class BrnDrawerBackdrop {
	protected readonly _drawer = injectBrnDrawerRoot('Backdrop');
	protected readonly _swiping = computed(() => brnDrawerDataSwiping(this._drawer.swipeDriver(), this._drawer.state()));
	protected readonly _popover = inject(BrnPopover);
	public readonly forceRender = input<boolean, unknown>(false, { transform: booleanAttribute });
	protected readonly _shown = computed(() => brnPopoverPresent(this._popover.api.state()));
	protected readonly _rendered = computed(() => this.forceRender() || !this._drawer.nested);

	constructor() {
		const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
		inject(DestroyRef).onDestroy(() => {
			element.removeAttribute('data-swiping');
		});
	}
}

@Directive({
	selector: '[brnDrawerPopup]',
	exportAs: 'brnDrawerPopup',
	providers: [family],
	hostDirectives: [BrnDialogPopup],
	host: {
		'[style.--nested-drawers]': '_drawer.nestedCount()',
		'[style.--drawer-swipe-movement-x.px]': '_drawer.swipeMovement().x',
		'[style.--drawer-swipe-movement-y.px]': '_drawer.swipeMovement().y',
		'[style.--drawer-snap-point-offset.px]': '_drawer.snapPointOffset()',
		'[style.--drawer-swipe-strength]': '_drawer.swipeStrength()',
		'[style.--drawer-swipe-progress]': '_drawer.nestedSwipeProgress()',
		'[attr.data-swipe-direction]': '_drawer.swipeDirection()',
		'[attr.data-swiping]': '_swiping() ? "" : null',
		'[style.transition]': '_holdsTransition() ? "none" : null',
		'[attr.data-swipe-dismiss]': '_drawer.swipeDismissed() ? "" : null',
		'[attr.data-expanded]': '_drawer.activeSnapPoint() === 1 ? "" : null',
		'[attr.data-nested-drawer-open]': '_drawer.nestedCount() > 0 ? "" : null',
		'[attr.data-nested-drawer-swiping]': '_drawer.nestedSwiping() ? "" : null',
		'[style.--drawer-height.px]': '_drawerHeight()',
		'[style.--drawer-frontmost-height.px]': '_drawer.frontmostHeight() > 0 ? _drawer.frontmostHeight() : null',
	},
})
export class BrnDrawerPopup {
	protected readonly _drawer = injectBrnDrawerRoot('Popup');
	protected readonly _swiping = computed(() => brnDrawerDataSwiping(this._drawer.swipeDriver(), this._drawer.state()));
	protected readonly _holdsTransition = computed(() => brnDrawerDriverHoldsTransition(this._drawer.swipeDriver()));
	private readonly _popover = inject(BrnPopover);
	protected readonly _drawerHeight = computed(() =>
		brnDrawerMeasuredHeight(this._drawer.state(), this._popover.endingStyle()),
	);
	private readonly _viewport = inject(BrnDrawerViewport, { optional: true });
	private readonly _element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _destroyRef = inject(DestroyRef);

	constructor() {
		if (this._viewport === null && isDevMode()) console.error(BRN_DRAWER_POPUP_OUTSIDE_VIEWPORT, this._element);
		this._destroyRef.onDestroy(() => {
			this._drawer.send({ type: 'popup-unmounted' });
		});
		afterNextRender({
			read: () => {
				brnDrawerRegisterSwipeProperties();
				this._measure();
				this._drawer.sendSwipeArea({
					type: 'area-popup-mounted',
					popupTransform: brnDrawerPopupTransform(this._element),
				});
				if (typeof ResizeObserver !== 'function') return;
				const observer = new ResizeObserver(() => {
					this._measure();
				});
				observer.observe(this._element);
				if (this._viewport !== null) observer.observe(this._viewport.element);
				this._destroyRef.onDestroy(() => {
					observer.disconnect();
				});
			},
		});
	}

	private _measure(): void {
		if (!this._element.isConnected) return;
		this._drawer.send({ type: 'measured', layout: brnDrawerMeasured(this._element, this._viewport?.element ?? null) });
	}
}

@Directive({
	selector: '[brnDrawerContent]',
	exportAs: 'brnDrawerContent',
	host: { 'data-drawer-content': '' },
})
export class BrnDrawerContent {
	constructor() {
		injectBrnDrawerRoot('Content');
	}
}

@Directive({
	selector: '[brnDrawerClose]',
	exportAs: 'brnDrawerClose',
	providers: [family],
	hostDirectives: [BrnDialogClose],
})
export class BrnDrawerClose {}

@Directive({
	selector: '[brnDrawerTitle]',
	exportAs: 'brnDrawerTitle',
	providers: [family],
	hostDirectives: [BrnDialogTitle],
})
export class BrnDrawerTitle {}

@Directive({
	selector: '[brnDrawerDescription]',
	exportAs: 'brnDrawerDescription',
	providers: [family],
	hostDirectives: [BrnDialogDescription],
})
export class BrnDrawerDescription {}
