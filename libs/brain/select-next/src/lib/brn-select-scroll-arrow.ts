import {
	Directive,
	ElementRef,
	InjectionToken,
	type OnDestroy,
	type OnInit,
	booleanAttribute,
	computed,
	inject,
	input,
} from '@angular/core';
import { brnPx } from '@spartan-ng/brain/core';
import { BrnPopover } from '@spartan-ng/brain/popover-next';
import { injectBrnSelectStore } from './brn-select-parent';
import type { BrnSelectScrollDirection } from './model/brn-select-model';

export const BRN_SELECT_SCROLL_DIRECTION = new InjectionToken<BrnSelectScrollDirection>('BrnSelectScrollDirection');

@Directive({
	host: {
		'aria-hidden': 'true',
		'[attr.data-direction]': 'direction',
		'[attr.data-visible]': 'visible() ? "" : null',
		'[attr.data-side]': '_side()',
		'[attr.hidden]': 'visible() || keepMounted() ? null : ""',
		'[style.position]': '"absolute"',
		'(mousemove)': 'onMouseMove($event)',
		'(mouseleave)': 'onMouseLeave()',
	},
})
export class BrnSelectScrollArrow implements OnInit, OnDestroy {
	public readonly direction = inject(BRN_SELECT_SCROLL_DIRECTION);
	public readonly keepMounted = input<boolean, unknown>(false, { transform: booleanAttribute });

	private readonly _select = injectBrnSelectStore(
		this.direction === 'up' ? 'brnSelectScrollUpArrow' : 'brnSelectScrollDownArrow',
	);
	private readonly _popover = inject(BrnPopover);
	private readonly _element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

	public readonly visible = computed(() => this._select.arrowVisible(this.direction));
	protected readonly _side = computed(() =>
		this._select.aligned() ? 'none' : (this._popover.api.placement()?.physicalSide ?? null),
	);

	ngOnInit(): void {
		this._select.send({ type: 'scroll-arrow-added' });
	}

	ngOnDestroy(): void {
		this._select.send({ type: 'scroll-arrow-removed' });
	}

	protected onMouseMove(event: MouseEvent): void {
		this._select.send({
			type: 'arrow-hovered',
			direction: this.direction,
			moved: event.movementX !== 0 || event.movementY !== 0,
			arrowHeight: brnPx(this._element.offsetHeight),
		});
	}

	protected onMouseLeave(): void {
		this._select.send({ type: 'arrow-left' });
	}
}

@Directive({
	selector: '[brnSelectScrollUpArrow]',
	exportAs: 'brnSelectScrollUpArrow',
	providers: [{ provide: BRN_SELECT_SCROLL_DIRECTION, useValue: 'up' }],
	hostDirectives: [{ directive: BrnSelectScrollArrow, inputs: ['keepMounted'] }],
})
export class BrnSelectScrollUpArrow {}

@Directive({
	selector: '[brnSelectScrollDownArrow]',
	exportAs: 'brnSelectScrollDownArrow',
	providers: [{ provide: BRN_SELECT_SCROLL_DIRECTION, useValue: 'down' }],
	hostDirectives: [{ directive: BrnSelectScrollArrow, inputs: ['keepMounted'] }],
})
export class BrnSelectScrollDownArrow {}
