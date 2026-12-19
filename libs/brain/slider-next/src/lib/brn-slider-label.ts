import {
	computed,
	DestroyRef,
	Directive,
	inject,
	input,
	type OnChanges,
	type OnInit,
	type SimpleChanges,
} from '@angular/core';
import { brnOptional, type BrnUnset } from '@spartan-ng/brain/core';
import { injectBrnSlider } from './brn-slider-token';

@Directive({
	selector: '[brnSliderLabel]',
	exportAs: 'brnSliderLabel',
	host: {
		'[attr.id]': 'labelId()',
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
export class BrnSliderLabel implements OnInit, OnChanges {
	protected readonly _slider = injectBrnSlider('BrnSliderLabel');
	private readonly _destroyRef = inject(DestroyRef);

	public readonly id = input<string | undefined, BrnUnset<string>>(undefined, { transform: brnOptional });
	public readonly labelId = computed(() => this.id() ?? this._slider.labelId());

	ngOnInit(): void {
		this._slider.send({ type: 'label-registered', id: this.id() ?? null });
		this._destroyRef.onDestroy(() => this._slider.send({ type: 'label-unregistered' }));
	}

	ngOnChanges(changes: SimpleChanges<BrnSliderLabel>): void {
		if (changes.id === undefined || changes.id.firstChange) return;
		this._slider.send({ type: 'label-id-changed', id: this.id() ?? null });
	}

	protected _clicked(): void {
		this._slider.send({ type: 'label-clicked' });
	}
}
