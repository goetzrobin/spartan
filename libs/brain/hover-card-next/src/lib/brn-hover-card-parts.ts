import { Directive, ElementRef, type OnDestroy, type Signal, computed, inject, input, signal } from '@angular/core';
import {
	BrnPopover,
	BrnPopoverArrow,
	BrnPopoverPortal,
	brnPopoverInstant,
	brnPopoverPresent,
} from '@spartan-ng/brain/popover-next';
import type { BrnHoverCardSize } from './model/brn-hover-card-viewport';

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
		'[attr.data-instant]': '_instant()',
		'[style.--popup-width.px]': '_size()?.width ?? null',
		'[style.--popup-height.px]': '_size()?.height ?? null',
		'[style.--positioner-width.px]': '_size()?.width ?? null',
		'[style.--positioner-height.px]': '_size()?.height ?? null',
		'(pointerenter)': 'onPointerEnter($event)',
		'(pointerleave)': 'onPointerLeave($event)',
		'(focusout)': 'onFocusOut($event)',
	},
})
export class BrnHoverCardContent implements OnDestroy {
	protected readonly _popover = injectHoverCard('brnHoverCardContent');
	public readonly id = input<string | undefined>(undefined);
	protected readonly _instant = computed(() => brnPopoverInstant(this._popover.api.state()));
	private readonly _unregister = this._popover.parts.registerContent(
		inject<ElementRef<HTMLElement>>(ElementRef).nativeElement,
		this.id,
	);

	private readonly _measured = signal<Signal<BrnHoverCardSize | undefined> | null>(null);
	protected readonly _size = computed(() => this._measured()?.() ?? null);

	private _hovered = false;

	ngOnDestroy(): void {
		this._unregister();
	}

	public measure(size: Signal<BrnHoverCardSize | undefined>): () => void {
		if (this._measured() !== null) {
			throw new Error('BrnHoverCard: brnHoverCardContent holds one brnHoverCardViewport, found a second one.');
		}
		this._measured.set(size);
		return () => {
			this._measured.set(null);
		};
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
