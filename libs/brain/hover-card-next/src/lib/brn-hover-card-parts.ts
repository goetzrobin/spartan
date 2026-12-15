import { Directive, ElementRef, type OnDestroy, computed, inject, input } from '@angular/core';
import {
	BrnPopover,
	BrnPopoverArrow,
	BrnPopoverPopupBase,
	BrnPopoverPortal,
	brnPopoverInstant,
	brnPopoverPresent,
	injectBrnPopoverInstantRule,
	injectBrnPopoverPositionerClass,
	provideBrnPopoverFamily,
} from '@spartan-ng/brain/popover-next';

function injectHoverCard(part: string): BrnPopover {
	const popover = inject(BrnPopover, { optional: true });
	if (popover === null) {
		throw new Error(
			`BrnHoverCard: ${part} must be placed inside an element with brnHoverCard. ` +
				'It reads its state from that element. ' +
				`Fix: wrap ${part} in an element with \`brnHoverCard\`.`,
		);
	}
	return popover;
}

@Directive({
	selector: '[brnHoverCardPopup]',
	exportAs: 'brnHoverCardPopup',
	providers: [provideBrnPopoverFamily('brnHoverCard', 'brnHoverCardPopup')],
	hostDirectives: [BrnPopoverPopupBase],
	host: {
		tabindex: '-1',
		'[id]': '_popover.contentId()',
		'[attr.data-instant]': '_instant()',
		'(pointerenter)': 'onPointerEnter($event)',
		'(pointerleave)': 'onPointerLeave($event)',
		'(focusout)': 'onFocusOut($event)',
	},
})
export class BrnHoverCardPopup implements OnDestroy {
	protected readonly _popover = injectHoverCard('brnHoverCardPopup');
	public readonly id = input<string | undefined>(undefined);
	public readonly positionerClass = input<string>(injectBrnPopoverPositionerClass());
	private readonly _rule = injectBrnPopoverInstantRule();
	protected readonly _instant = computed(() => brnPopoverInstant(this._popover.api.state(), this._rule));
	private readonly _unregister = this._popover.parts.registerContent(
		inject<ElementRef<HTMLElement>>(ElementRef).nativeElement,
		{ id: this.id, instant: this._instant, positionerClass: this.positionerClass },
	);

	private _hovered = false;

	ngOnDestroy(): void {
		this._unregister();
	}

	protected onPointerEnter(event: PointerEvent): void {
		if (event.pointerType !== 'mouse') return;
		this._hovered = true;
		this._popover.hover.popupEntered();
	}

	protected onPointerLeave(event: PointerEvent): void {
		if (event.pointerType !== 'mouse') return;
		this._hovered = false;
		this._popover.hover.popupLeft(this._trigger(), event);
	}

	protected onFocusOut(event: FocusEvent): void {
		if (!this._hovered) this._popover.hover.popupBlurred(this._trigger(), event);
	}

	private _trigger(): HTMLElement | null {
		return this._popover.parts.triggerElement(this._popover.hover.owner());
	}
}

@Directive({
	selector: '[brnHoverCardPortal]',
	exportAs: 'brnHoverCardPortal',
	hostDirectives: [
		{
			directive: BrnPopoverPortal,
			inputs: [
				'brnPopoverPortalContext: brnHoverCardPortalContext',
				'brnPopoverPortalHandle: brnHoverCardPortalHandle',
				'brnPopoverPortalContainer: brnHoverCardPortalContainer',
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

@Directive({
	selector: '[brnHoverCardBackdrop]',
	exportAs: 'brnHoverCardBackdrop',
	host: {
		role: 'presentation',
		'[attr.hidden]': '_shown() ? null : ""',
		'[style.pointer-events]': '"none"',
		'[style.user-select]': '"none"',
		'[attr.data-open]': '_popover.isOpen() ? "" : null',
		'[attr.data-closed]': '_popover.isOpen() ? null : ""',
		'[attr.data-starting-style]': '_popover.startingStyle() ? "" : null',
		'[attr.data-ending-style]': '_popover.endingStyle() ? "" : null',
	},
})
export class BrnHoverCardBackdrop {
	protected readonly _popover = injectHoverCard('brnHoverCardBackdrop');
	protected readonly _shown = computed(() => brnPopoverPresent(this._popover.api.state()));
}
