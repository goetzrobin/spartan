import { afterNextRender, DestroyRef, Directive, ElementRef, inject, untracked } from '@angular/core';
import { brnPx } from '@spartan-ng/brain/core';
import {
	brnSliderActiveElement,
	type BrnSliderAxis,
	brnSliderEdgesOf,
	brnSliderHitsOf,
	brnSliderPointOf,
	brnSliderPressedThumbOf,
	brnSliderThumbAt,
} from './brn-slider-dom';
import { injectBrnSlider } from './brn-slider-token';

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
		'(document:pointermove)': '_moved($event)',
		'(document:pointerup)': '_released($event)',
		'(document:pointercancel)': '_cancelled($event)',
	},
})
export class BrnSliderControl {
	protected readonly _slider = injectBrnSlider('BrnSliderControl');
	private readonly _element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _destroyRef = inject(DestroyRef);
	protected readonly _observed = afterNextRender(() => {
		this._observe();
	});

	private _axis(): BrnSliderAxis {
		return { orientation: untracked(this._slider.settings.orientation), direction: this._slider.direction() };
	}

	protected _pressed(event: PointerEvent): void {
		const axis = this._axis();
		const thumbs = this._slider.thumbElements();
		const point = brnSliderPointOf(event, axis);
		const index = brnSliderThumbAt(thumbs, event.target);
		const active = brnSliderThumbAt(thumbs, brnSliderActiveElement(this._element));
		this._slider.send({
			type: 'control-pressed',
			cause: event,
			pointerId: event.pointerId,
			button: event.button,
			prevented: event.defaultPrevented,
			point,
			edges: brnSliderEdgesOf(this._element, axis),
			thumbs: brnSliderHitsOf(thumbs, axis.orientation),
			pressedThumb: brnSliderPressedThumbOf(thumbs, index, point, axis.orientation),
			pressedDisabledThumb: index !== null && thumbs[index]?.input?.disabled === true,
			focusedThumb: active,
		});
	}

	protected _mousePressed(event: MouseEvent): void {
		if (event.button === 0) event.preventDefault();
	}

	protected _moved(event: PointerEvent): void {
		if (!this._pressing()) return;
		const axis = this._axis();
		this._slider.send({
			type: 'pointer-moved',
			cause: event,
			pointerId: event.pointerId,
			buttons: event.buttons,
			point: brnSliderPointOf(event, axis),
			edges: brnSliderEdgesOf(this._element, axis),
		});
	}

	protected _released(event: PointerEvent): void {
		this._slider.send({ type: 'pointer-released', cause: event, pointerId: event.pointerId });
	}

	protected _cancelled(event: PointerEvent): void {
		this._slider.send({ type: 'pointer-cancelled', cause: event, pointerId: event.pointerId });
	}

	private _pressing(): boolean {
		const state = untracked(this._slider.state);
		return state.kind === 'live' && state.gesture.kind === 'pressed';
	}

	private _observe(): void {
		const view = this._element.ownerDocument.defaultView;
		if (view === null || typeof view.ResizeObserver !== 'function') return;
		const measure = () => {
			const rect = this._element.getBoundingClientRect();
			const vertical = untracked(this._slider.settings.orientation) === 'vertical';
			this._slider.send({ type: 'control-resized', size: brnPx(vertical ? rect.height : rect.width) });
		};
		const observer = new view.ResizeObserver(measure);
		observer.observe(this._element);
		measure();
		this._destroyRef.onDestroy(() => {
			observer.disconnect();
		});
	}
}
