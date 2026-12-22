import { computed, Directive } from '@angular/core';
import { injectBrnSlider } from './brn-slider-token';
import { brnSliderRangeModeOf } from './model/brn-slider-model';

@Directive({
	selector: '[brnSliderIndicator]',
	exportAs: 'brnSliderIndicator',
	host: {
		'data-brn-slider-indicator': '',
		'[style]': '_slider.indicatorStyle()',
		'[attr.data-orientation]': '_slider.marks().orientation',
		'[attr.data-disabled]': '_slider.marks().disabled',
		'[attr.data-dragging]': '_slider.marks().dragging',
		'[attr.data-touched]': '_slider.marks().touched',
		'[attr.data-dirty]': '_slider.marks().dirty',
		'[attr.data-filled]': '_slider.marks().filled',
		'[attr.data-focused]': '_slider.marks().focused',
		'[attr.data-valid]': '_slider.marks().valid',
		'[attr.data-invalid]': '_slider.marks().invalid',
		'[attr.data-range-drag]': '_rangeDrag()',
	},
})
export class BrnSliderIndicator {
	protected readonly _slider = injectBrnSlider('BrnSliderIndicator');
	protected readonly _rangeDrag = computed(() => {
		const mode = brnSliderRangeModeOf({ rangeDrag: this._slider.settings.rangeDrag(), values: this._slider.values() });
		return mode === 'none' ? null : mode;
	});
}
