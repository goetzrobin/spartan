import { isPlatformServer } from '@angular/common';
import {
	type AfterContentInit,
	afterNextRender,
	CSP_NONCE,
	DestroyRef,
	Directive,
	ElementRef,
	inject,
	NgZone,
	PLATFORM_ID,
	untracked,
} from '@angular/core';
import { brnPointerTypeOf, brnPx } from '@spartan-ng/brain/core';
import {
	brnSliderActiveElement,
	type BrnSliderAxis,
	brnSliderEdgesOf,
	brnSliderHitsOf,
	brnSliderPointOf,
	brnSliderPressedThumbOf,
	brnSliderThumbAt,
} from './brn-slider-dom';
import { brnSliderPrehydrate } from './brn-slider-prehydration';
import { injectBrnSlider } from './brn-slider-token';
import type { BrnSliderContact } from './model/brn-slider-model';

@Directive({
	selector: '[brnSliderControl]',
	exportAs: 'brnSliderControl',
	host: {
		'data-brn-slider-control': '',
		'[attr.data-orientation]': '_slider.marks().orientation',
		'[attr.data-disabled]': '_slider.marks().disabled',
		'[attr.data-dragging]': '_slider.marks().dragging',
		'[attr.data-touched]': '_slider.marks().touched',
		'[attr.data-dirty]': '_slider.marks().dirty',
		'[attr.data-filled]': '_slider.marks().filled',
		'[attr.data-focused]': '_slider.marks().focused',
		'[attr.data-valid]': '_slider.marks().valid',
		'[attr.data-invalid]': '_slider.marks().invalid',
		'(pointerdown)': '_pressed($event)',
		'(mousedown)': '_mousePressed($event)',
	},
})
export class BrnSliderControl implements AfterContentInit {
	protected readonly _slider = injectBrnSlider('BrnSliderControl');
	private readonly _element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _destroyRef = inject(DestroyRef);
	private readonly _zone = inject(NgZone);
	private readonly _server = isPlatformServer(inject(PLATFORM_ID));
	private readonly _nonce = inject(CSP_NONCE, { optional: true });
	protected readonly _observed = afterNextRender(() => {
		this._observe();
		this._listen();
	});

	ngAfterContentInit(): void {
		if (!this._server) return;
		brnSliderPrehydrate(this._element, untracked(this._slider.settings.thumbAlignment), this._nonce);
	}

	private _axis(): BrnSliderAxis {
		return { orientation: untracked(this._slider.settings.orientation), direction: this._slider.direction() };
	}

	private _contactOf(
		target: EventTarget | null,
		at: { readonly clientX: number; readonly clientY: number },
	): BrnSliderContact {
		const axis = this._axis();
		const thumbs = this._slider.thumbElements();
		const point = brnSliderPointOf(at, axis);
		const index = brnSliderThumbAt(thumbs, target);
		return {
			point,
			edges: brnSliderEdgesOf(this._element, axis),
			thumbs: brnSliderHitsOf(thumbs, axis.orientation),
			pressedThumb: brnSliderPressedThumbOf(thumbs, index, point, axis.orientation),
			pressedDisabledThumb: index !== null && thumbs[index]?.input?.disabled === true,
		};
	}

	protected _pressed(event: PointerEvent): void {
		this._slider.send({
			type: 'control-pressed',
			cause: event,
			pointerId: event.pointerId,
			button: event.button,
			prevented: event.defaultPrevented,
			focusedThumb: brnSliderThumbAt(this._slider.thumbElements(), brnSliderActiveElement(this._element)),
			pointerType: brnPointerTypeOf(event),
			...this._contactOf(event.target, event),
		});
	}

	protected _mousePressed(event: MouseEvent): void {
		this._slider.send({ type: 'control-mouse-pressed', cause: event, button: event.button });
	}

	private _listen(): void {
		const touched = (event: TouchEvent) => {
			const touch = event.changedTouches[0];
			if (touch === undefined) return;
			this._zone.run(() =>
				this._slider.send({
					type: 'control-touched',
					cause: event,
					identifier: touch.identifier,
					...this._contactOf(event.target, touch),
				}),
			);
		};
		this._element.addEventListener('touchstart', touched, { passive: true });
		this._destroyRef.onDestroy(() => {
			this._element.removeEventListener('touchstart', touched);
		});
	}

	private _observe(): void {
		const view = this._element.ownerDocument.defaultView;
		if (view === null || typeof view.ResizeObserver !== 'function') return;
		const measure = () => {
			const rect = this._element.getBoundingClientRect();
			this._slider.send({ type: 'control-resized', size: { width: brnPx(rect.width), height: brnPx(rect.height) } });
		};
		const observer = new view.ResizeObserver(() => {
			measure();
			this._slider.render();
		});
		observer.observe(this._element);
		measure();
		this._destroyRef.onDestroy(() => {
			observer.disconnect();
		});
	}
}
