import { Directive } from '@angular/core';
import { injectBrnSlider } from './brn-slider-token';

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
	},
})
export class BrnSliderIndicator {
	protected readonly _slider = injectBrnSlider('BrnSliderIndicator');
}
