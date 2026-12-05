import { Directive, ElementRef, type OnDestroy, inject, input } from '@angular/core';
import { BrnPopover, BrnPopoverArrow, BrnPopoverPortal } from '@spartan-ng/brain/popover-next';

function injectHoverCard(part: string): BrnPopover {
	const popover = inject(BrnPopover, { optional: true });
	if (popover === null) throw new Error(`BrnHoverCard: ${part} must be placed inside an element with brnHoverCard.`);
	return popover;
}

@Directive({
	selector: '[brnHoverCardContent]',
	exportAs: 'brnHoverCardContent',
	host: {
		tabindex: '-1',
		'[id]': '_popover.contentId()',
		'[attr.data-open]': '_popover.isOpen() ? "" : null',
		'[attr.data-closed]': '_popover.isOpen() ? null : ""',
		'[attr.data-starting-style]': '_popover.startingStyle() ? "" : null',
		'[attr.data-ending-style]': '_popover.endingStyle() ? "" : null',
		'(pointerenter)': 'onPointerEnter()',
		'(pointerleave)': 'onPointerLeave($event)',
	},
})
export class BrnHoverCardContent implements OnDestroy {
	protected readonly _popover = injectHoverCard('brnHoverCardContent');
	public readonly id = input<string | undefined>(undefined);
	private readonly _unregister = this._popover.parts.registerContent(
		inject<ElementRef<HTMLElement>>(ElementRef).nativeElement,
		this.id,
	);

	ngOnDestroy(): void {
		this._unregister();
	}

	protected onPointerEnter(): void {
		this._popover.hover.popupEntered();
	}

	protected onPointerLeave(event: PointerEvent): void {
		if (event.pointerType !== 'mouse') return;
		this._popover.hover.popupLeft(this._popover.parts.triggerElement(this._popover.hover.owner()), event);
	}
}

@Directive({
	selector: '[brnHoverCardPortal]',
	hostDirectives: [
		{
			directive: BrnPopoverPortal,
			inputs: [
				'brnPopoverPortalContext: brnHoverCardPortalContext',
				'brnPopoverPortalHandle: brnHoverCardPortalHandle',
			],
		},
	],
})
export class BrnHoverCardPortal {}

@Directive({
	selector: '[brnHoverCardArrow]',
	exportAs: 'brnHoverCardArrow',
	hostDirectives: [BrnPopoverArrow],
})
export class BrnHoverCardArrow {}
