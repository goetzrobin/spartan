import { Directive, ElementRef, type OnDestroy, computed, inject, input } from '@angular/core';
import {
	BrnPopover,
	BrnPopoverArrow,
	BrnPopoverPopupBase,
	BrnPopoverPortal,
	BrnPopoverViewport,
	BrnPopoverViewportContent,
	injectBrnPopoverPositionerClass,
	provideBrnPopoverFamily,
} from '@spartan-ng/brain/popover-next';
import { brnTooltipOf } from './brn-tooltip';

function injectTooltip(part: string): BrnPopover {
	const popover = inject(BrnPopover, { optional: true });
	if (popover === null) {
		throw new Error(
			`BrnTooltip: ${part} must be placed inside an element with brnTooltip. ` +
				'It reads its state from that element. ' +
				`Fix: wrap ${part} in an element with \`brnTooltip\`.`,
		);
	}
	return popover;
}

@Directive({
	selector: '[brnTooltipPopup]',
	exportAs: 'brnTooltipPopup',
	providers: [provideBrnPopoverFamily('brnTooltip')],
	hostDirectives: [BrnPopoverPopupBase],
	host: {
		role: 'tooltip',
		'[id]': '_popover.contentId()',
		'[attr.data-instant]': '_tooltip?.dataInstant() ?? null',
		'[style.pointer-events]': '_tooltip?.inert() ? "none" : null',
		'(pointerenter)': 'onPointerEnter()',
		'(pointerleave)': 'onPointerLeave($event)',
	},
})
export class BrnTooltipPopup implements OnDestroy {
	protected readonly _popover = injectTooltip('brnTooltipPopup');
	protected readonly _tooltip = brnTooltipOf(this._popover);
	public readonly id = input<string | undefined>(undefined);
	public readonly positionerClass = input<string>(injectBrnPopoverPositionerClass());
	private readonly _unregister = this._popover.parts.registerContent(
		inject<ElementRef<HTMLElement>>(ElementRef).nativeElement,
		{
			id: this.id,
			instant: computed(() => this._tooltip?.dataInstant() ?? null),
			positionerClass: this.positionerClass,
			initialFocus: null,
		},
	);

	ngOnDestroy(): void {
		this._unregister();
	}

	protected onPointerEnter(): void {
		this._tooltip?.enterContent();
	}

	protected onPointerLeave(event: PointerEvent): void {
		if (event.pointerType === 'mouse') this._tooltip?.leaveContent(event);
	}
}

@Directive({
	selector: '[brnTooltipPortal]',
	exportAs: 'brnTooltipPortal',
	hostDirectives: [
		{
			directive: BrnPopoverPortal,
			inputs: [
				'brnPopoverPortalContext: brnTooltipPortalContext',
				'brnPopoverPortalHandle: brnTooltipPortalHandle',
				'brnPopoverPortalContainer: brnTooltipPortalContainer',
			],
		},
	],
})
export class BrnTooltipPortal {}

@Directive({
	selector: '[brnTooltipArrow]',
	exportAs: 'brnTooltipArrow',
	hostDirectives: [BrnPopoverArrow],
})
export class BrnTooltipArrow {}

@Directive({
	selector: '[brnTooltipViewport]',
	exportAs: 'brnTooltipViewport',
	hostDirectives: [BrnPopoverViewport],
	host: { '[attr.data-instant]': '_tooltip?.dataInstant() ?? null' },
})
export class BrnTooltipViewport {
	protected readonly _tooltip = brnTooltipOf(injectTooltip('brnTooltipViewport'));
}

@Directive({ selector: '[brnTooltipViewportContent]', hostDirectives: [BrnPopoverViewportContent] })
export class BrnTooltipViewportContent {}
