import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { brnOptional, type BrnUnset } from '@spartan-ng/brain/core';
import { injectBrnSlider } from './brn-slider-token';

const SEPARATOR = ' – ';

@Component({
	selector: '[brnSliderValue],brn-slider-value',
	exportAs: 'brnSliderValue',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		'[attr.aria-live]': 'ariaLive() ?? "off"',
		'[attr.for]': '_for()',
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
	template: `
		<ng-content>{{ text() }}</ng-content>
	`,
})
export class BrnSliderValue {
	protected readonly _slider = injectBrnSlider('BrnSliderValue');

	public readonly ariaLive = input<string | undefined, BrnUnset<string>>(undefined, {
		alias: 'aria-live',
		transform: brnOptional,
	});

	public readonly values = this._slider.values;
	public readonly formattedValues = computed(() => this._slider.values().map((value) => this._slider.format(value)));
	public readonly text = computed(() => this.formattedValues().join(SEPARATOR));
	protected readonly _for = computed(() => {
		const ids = this._slider.inputIds().join(' ').trim();
		return ids.length === 0 ? null : ids;
	});
}
