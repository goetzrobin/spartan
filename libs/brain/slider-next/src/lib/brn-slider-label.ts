import { DestroyRef, Directive, inject, type OnInit } from '@angular/core';
import { injectBrnSlider } from './brn-slider-token';

@Directive({
	selector: '[brnSliderLabel]',
	exportAs: 'brnSliderLabel',
	host: {
		'[attr.id]': '_slider.labelId()',
		'[attr.data-orientation]': '_slider.marks().orientation',
		'[attr.data-disabled]': '_slider.marks().disabled',
		'[attr.data-dragging]': '_slider.marks().dragging',
		'[attr.data-touched]': '_slider.marks().touched',
		'[attr.data-dirty]': '_slider.marks().dirty',
		'[attr.data-filled]': '_slider.marks().filled',
		'[attr.data-focused]': '_slider.marks().focused',
		'[attr.data-valid]': '_slider.marks().valid',
		'[attr.data-invalid]': '_slider.marks().invalid',
		'(click)': '_clicked()',
	},
})
export class BrnSliderLabel implements OnInit {
	protected readonly _slider = injectBrnSlider('BrnSliderLabel');
	private readonly _destroyRef = inject(DestroyRef);

	ngOnInit(): void {
		this._slider.send({ type: 'label-registered' });
		this._destroyRef.onDestroy(() => this._slider.send({ type: 'label-unregistered' }));
	}

	protected _clicked(): void {
		this._slider.send({ type: 'label-clicked' });
	}
}
