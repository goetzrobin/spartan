import {
	booleanAttribute,
	computed,
	Directive,
	ElementRef,
	HostAttributeToken,
	inject,
	input,
	NgZone,
	type OnDestroy,
	type OnInit,
} from '@angular/core';
import { brnDefaultButtonType, brnOptional, type BrnUnset } from '@spartan-ng/brain/core';
import type { BrnInitialFocus } from './brn-popover-api';
import { brnKeepFocusInside } from './brn-popover-focus-keeper';
import { BrnPopoverIds } from './brn-popover-ids';
import { injectBrnPopoverPopupInstantRule } from './brn-popover-instant-rule';
import { injectBrnPopoverParent } from './brn-popover-parent';
import { BrnPopoverPopupBase } from './brn-popover-popup-base';
import { injectBrnPopoverPositionerClass } from './brn-popover-positioner-class';
import { brnPopupPressType } from './brn-popover-press-target';
import { brnTabbables } from './brn-popover-tabbables';
import { brnPopoverInstant, brnPopoverLabelledBy } from './model/brn-popover-derived';

@Directive({
	selector: '[brnPopoverPopup]',
	exportAs: 'brnPopoverPopup',
	hostDirectives: [BrnPopoverPopupBase],
	host: {
		role: 'dialog',
		tabindex: '-1',
		'[attr.role]': '_popover.behavior.role()',
		'[id]': '_popover.contentId()',
		'[attr.aria-labelledby]': '_labelledBy()',
		'[attr.aria-describedby]': '_describedBy()',
		'[attr.aria-modal]': '_popover.activeModal() === true ? "true" : null',
		'[attr.data-instant]': '_instant()',
		'(keydown)': 'onKeyDown($event)',
		'(pointerenter)': 'onPointerEnter($event)',
		'(pointerleave)': 'onPointerLeave($event)',
		'(pointerdown)': 'onPointerDown($event)',
	},
})
export class BrnPopoverPopup implements OnDestroy {
	protected readonly _popover = injectBrnPopoverParent('brnPopoverPopup');
	private readonly _element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	public readonly id = input<string | undefined>(undefined);
	public readonly initialFocus = input<BrnInitialFocus | undefined>(undefined);
	public readonly positionerClass = input<string>(injectBrnPopoverPositionerClass());
	private readonly _unregister = this._popover.parts.registerContent(this._element, {
		id: this.id,
		instant: computed(() => this._instant()),
		positionerClass: this.positionerClass,
		initialFocus: this.initialFocus,
	});
	private readonly _zone = inject(NgZone);
	private readonly _release =
		typeof MutationObserver === 'undefined'
			? null
			: this._zone.runOutsideAngular(() =>
					brnKeepFocusInside(
						this._element,
						() => this._popover.isOpen(),
						() => this._popover.activeModal() !== false,
						(lastTabbable) => {
							this._zone.run(() => this._popover.send({ type: 'popup-focus-lost', lastTabbable }));
						},
					),
				);

	public readonly ariaDescribedby = input<string | undefined, BrnUnset<string>>(
		inject(new HostAttributeToken('aria-describedby'), { optional: true }) ?? undefined,
		{ alias: 'aria-describedby', transform: brnOptional },
	);
	protected readonly _describedBy = computed(() => this.ariaDescribedby() ?? this._popover.parts.descriptionId());

	private readonly _rule = injectBrnPopoverPopupInstantRule();
	protected readonly _instant = computed(() => brnPopoverInstant(this._popover.api.state(), this._rule));

	protected readonly _labelledBy = computed(() =>
		brnPopoverLabelledBy(this._popover.api.state(), this._popover.parts.titleId()),
	);

	ngOnDestroy(): void {
		this._unregister();
		this._release?.();
	}

	protected onPointerEnter(event: PointerEvent): void {
		if (event.pointerType === 'mouse') this._popover.hover.popupEntered();
	}

	protected onPointerDown(event: PointerEvent): void {
		this._popover.send({ type: brnPopupPressType(event) }, event);
	}

	protected onPointerLeave(event: PointerEvent): void {
		if (event.pointerType !== 'mouse') return;
		const owner = this._popover.hover.owner();
		this._popover.hover.popupLeft(this._popover.parts.triggerElement(owner), event);
	}

	protected onKeyDown(event: KeyboardEvent): void {
		if (event.key !== 'Tab' || event.defaultPrevented) return;
		const inside = brnTabbables(this._element);
		const edge = event.shiftKey ? inside[0] : inside.at(-1);
		const active = this._element.ownerDocument.activeElement;
		if (active !== this._element && active !== (edge ?? this._element)) return;
		event.preventDefault();
		this._popover.send({ type: 'focus-guard', guard: event.shiftKey ? 'before-popup' : 'after-popup' });
	}
}

@Directive({
	selector: '[brnPopoverClose]',
	exportAs: 'brnPopoverClose',
	host: {
		'[attr.disabled]': '_native && disabled() ? "" : null',
		'[attr.aria-disabled]': 'disabled() ? "true" : null',
		'[attr.data-disabled]': 'disabled() ? "" : null',
		'(click)': 'close($event)',
	},
})
export class BrnPopoverClose implements OnInit, OnDestroy {
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

	private readonly _popover = injectBrnPopoverParent('brnPopoverClose');
	protected readonly _native = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement instanceof HTMLButtonElement;
	private _unregister: (() => void) | null = null;

	constructor() {
		brnDefaultButtonType();
	}

	ngOnInit(): void {
		this._unregister = this._popover.parts.registerClose();
	}

	ngOnDestroy(): void {
		this._unregister?.();
	}

	protected close(event: MouseEvent): void {
		if (this.disabled()) return;
		this._popover.send({ type: 'close-press', reason: 'close-press' }, event);
	}
}

@Directive({
	selector: '[brnPopoverTitle]',
	exportAs: 'brnPopoverTitle',
	host: { '[id]': 'titleId()' },
})
export class BrnPopoverTitle implements OnInit, OnDestroy {
	public readonly id = input<string | undefined>(undefined);

	private readonly _popover = injectBrnPopoverParent('brnPopoverTitle');
	private readonly _generatedId = inject(BrnPopoverIds).next('title');
	private readonly _element = inject<ElementRef<Element>>(ElementRef).nativeElement;
	private _unregister: (() => void) | null = null;

	public readonly titleId = computed(() => this.id() ?? this._generatedId);

	ngOnInit(): void {
		this._unregister = this._popover.parts.registerTitle({ id: this.titleId, element: this._element });
	}

	ngOnDestroy(): void {
		this._unregister?.();
	}
}

@Directive({
	selector: '[brnPopoverDescription]',
	exportAs: 'brnPopoverDescription',
	host: { '[id]': 'descriptionId()' },
})
export class BrnPopoverDescription implements OnInit, OnDestroy {
	public readonly id = input<string | undefined>(undefined);

	private readonly _popover = injectBrnPopoverParent('brnPopoverDescription');
	private readonly _generatedId = inject(BrnPopoverIds).next('description');
	private readonly _element = inject<ElementRef<Element>>(ElementRef).nativeElement;
	private _unregister: (() => void) | null = null;

	public readonly descriptionId = computed(() => this.id() ?? this._generatedId);

	ngOnInit(): void {
		this._unregister = this._popover.parts.registerDescription({ id: this.descriptionId, element: this._element });
	}

	ngOnDestroy(): void {
		this._unregister?.();
	}
}
